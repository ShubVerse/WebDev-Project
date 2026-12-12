const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { AppError } = require('../middleware/errorHandler');
const { sanitizeQuizForStudent } = require('../utils/quizSanitizer');
const { isValidObjectId } = require('../utils/validation');

const GRACE_WINDOW_MS = 5000;

/**
 * Normalizes incoming answers payload into a Map<questionIdString, selectedOptionNumber|null>.
 */
const normalizeAnswersMap = (rawAnswers) => {
  const map = new Map();
  if (!rawAnswers) return map;

  if (Array.isArray(rawAnswers)) {
    for (const item of rawAnswers) {
      if (item && item.questionId) {
        const option =
          item.selectedOption === null || item.selectedOption === undefined
            ? null
            : Number(item.selectedOption);
        if (option === null || (Number.isInteger(option) && option >= 0 && option <= 3)) {
          map.set(String(item.questionId), option);
        }
      }
    }
  } else if (typeof rawAnswers === 'object') {
    for (const [qId, opt] of Object.entries(rawAnswers)) {
      const option = opt === null || opt === undefined ? null : Number(opt);
      if (option === null || (Number.isInteger(option) && option >= 0 && option <= 3)) {
        map.set(String(qId), option);
      }
    }
  }
  return map;
};

/**
 * Evaluates and finalizes a QuizAttempt strictly on the server using Quiz ground truth.
 */
const evaluateAndFinalizeAttempt = async (attempt, quiz, incomingAnswers, forceTimedOut = false) => {
  const now = new Date();
  const maxAllowedMs = quiz.duration * 60 * 1000;
  const elapsedMs = Math.max(0, now.getTime() - new Date(attempt.startedAt).getTime());
  const expired = forceTimedOut || now.getTime() > new Date(attempt.expiresAt).getTime() + GRACE_WINDOW_MS;

  // Merge stored answers with newly submitted answers (submitted answers take precedence)
  const answerMap = new Map();
  for (const saved of attempt.answers || []) {
    answerMap.set(String(saved.questionId), saved.selectedOption);
  }
  const incomingMap = normalizeAnswersMap(incomingAnswers);
  for (const [qId, opt] of incomingMap.entries()) {
    answerMap.set(qId, opt);
  }

  let score = 0;
  let totalMarks = 0;
  let correctAnswers = 0;
  let incorrectAnswers = 0;
  let unansweredQuestions = 0;
  const normalizedEntries = [];

  for (const question of quiz.questions) {
    const qId = String(question._id);
    const marks = Number(question.marks) || 1;
    totalMarks += marks;

    const selectedOption = answerMap.has(qId) ? answerMap.get(qId) : null;
    normalizedEntries.push({
      questionId: question._id,
      selectedOption,
    });

    if (selectedOption === null || selectedOption === undefined) {
      unansweredQuestions += 1;
    } else if (selectedOption === question.correctAnswer) {
      correctAnswers += 1;
      score += marks;
    } else {
      incorrectAnswers += 1;
    }
  }

  const percentage =
    totalMarks > 0 ? Math.round((score / totalMarks) * 10000) / 100 : 0;
  const passed = percentage >= quiz.passingPercentage;
  const timeTakenSeconds = Math.min(
    Math.round(elapsedMs / 1000),
    Math.round(maxAllowedMs / 1000)
  );

  attempt.answers = normalizedEntries;
  attempt.score = score;
  attempt.totalMarks = totalMarks;
  attempt.percentage = percentage;
  attempt.passed = passed;
  attempt.totalQuestions = quiz.questions.length;
  attempt.correctAnswers = correctAnswers;
  attempt.incorrectAnswers = incorrectAnswers;
  attempt.unansweredQuestions = unansweredQuestions;
  attempt.submittedAt = now;
  attempt.timeTaken = timeTakenSeconds;
  attempt.status = expired ? 'timed_out' : 'submitted';

  await attempt.save();
  return attempt;
};

/**
 * POST /api/attempts/start
 * Starts a new quiz attempt or resumes an active non-expired in_progress attempt.
 */
const startAttempt = async (req, res, next) => {
  try {
    const { quizId } = req.body;
    if (!isValidObjectId(quizId)) {
      throw new AppError('Invalid quiz ID.', 400);
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz || !quiz.isPublished) {
      throw new AppError('Quiz not found or currently unavailable.', 404);
    }
    if (!quiz.questions || quiz.questions.length === 0) {
      throw new AppError('This quiz does not contain any questions yet.', 400);
    }

    const now = new Date();
    const existing = await QuizAttempt.findOne({
      studentId: req.user._id,
      quizId: quiz._id,
      status: 'in_progress',
    }).sort({ createdAt: -1 });

    if (existing) {
      if (now.getTime() < new Date(existing.expiresAt).getTime()) {
        const remainingSeconds = Math.max(
          0,
          Math.floor((new Date(existing.expiresAt).getTime() - now.getTime()) / 1000)
        );
        return res.json({
          success: true,
          resumed: true,
          attempt: {
            _id: existing._id,
            quizId: existing.quizId,
            startedAt: existing.startedAt,
            expiresAt: existing.expiresAt,
            remainingSeconds,
            answers: existing.answers,
            status: existing.status,
          },
          quiz: sanitizeQuizForStudent(quiz),
        });
      }

      // Auto-finalize stale expired attempt before starting a fresh one
      await evaluateAndFinalizeAttempt(existing, quiz, existing.answers, true);
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + quiz.duration * 60 * 1000);

    const attempt = await QuizAttempt.create({
      studentId: req.user._id,
      quizId: quiz._id,
      totalMarks: quiz.totalMarks,
      totalQuestions: quiz.questions.length,
      unansweredQuestions: quiz.questions.length,
      startedAt,
      expiresAt,
      status: 'in_progress',
      answers: [],
    });

    res.status(201).json({
      success: true,
      resumed: false,
      attempt: {
        _id: attempt._id,
        quizId: attempt.quizId,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        remainingSeconds: quiz.duration * 60,
        answers: attempt.answers,
        status: attempt.status,
      },
      quiz: sanitizeQuizForStudent(quiz),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/attempts/:id/progress
 * Saves selected answers periodically during an active quiz attempt.
 */
const saveProgress = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid attempt ID.', 400);
    }

    const attempt = await QuizAttempt.findById(id);
    if (!attempt) {
      throw new AppError('Quiz attempt not found.', 404);
    }
    if (String(attempt.studentId) !== String(req.user._id)) {
      throw new AppError('You do not have access to this attempt.', 403);
    }
    if (attempt.status !== 'in_progress') {
      throw new AppError('Cannot update answers after quiz submission.', 409);
    }

    const quiz = await Quiz.findById(attempt.quizId);
    if (!quiz) {
      throw new AppError('Associated quiz no longer exists.', 404);
    }

    const now = new Date();
    if (now.getTime() > new Date(attempt.expiresAt).getTime() + GRACE_WINDOW_MS) {
      const finalized = await evaluateAndFinalizeAttempt(attempt, quiz, req.body.answers, true);
      return res.json({
        success: true,
        autoSubmitted: true,
        message: 'Time expired. Attempt was automatically submitted.',
        attemptId: finalized._id,
      });
    }

    const answerMap = normalizeAnswersMap(req.body.answers);
    const validIds = new Set(quiz.questions.map((q) => String(q._id)));
    const nextAnswers = [];
    for (const [qId, opt] of answerMap.entries()) {
      if (validIds.has(qId)) {
        nextAnswers.push({ questionId: qId, selectedOption: opt });
      }
    }

    attempt.answers = nextAnswers;
    await attempt.save();

    res.json({
      success: true,
      autoSubmitted: false,
      savedCount: nextAnswers.filter((a) => a.selectedOption !== null).length,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/attempts/submit
 * Submits an active quiz attempt, evaluates score strictly on the server, and prevents duplicate submissions.
 */
const submitAttempt = async (req, res, next) => {
  try {
    const { attemptId, answers, timedOut } = req.body;
    if (!isValidObjectId(attemptId)) {
      throw new AppError('Invalid attempt ID.', 400);
    }

    const attempt = await QuizAttempt.findById(attemptId);
    if (!attempt) {
      throw new AppError('Quiz attempt not found.', 404);
    }
    if (String(attempt.studentId) !== String(req.user._id)) {
      throw new AppError('You do not have permission to submit this attempt.', 403);
    }
    if (attempt.status !== 'in_progress') {
      throw new AppError('This quiz attempt has already been submitted.', 409);
    }

    const quiz = await Quiz.findById(attempt.quizId);
    if (!quiz) {
      throw new AppError('Associated quiz not found.', 404);
    }

    const evaluated = await evaluateAndFinalizeAttempt(
      attempt,
      quiz,
      answers,
      Boolean(timedOut)
    );

    res.json({
      success: true,
      message:
        evaluated.status === 'timed_out'
          ? 'Time expired. Quiz was automatically submitted and evaluated.'
          : 'Quiz submitted and evaluated successfully.',
      result: {
        _id: evaluated._id,
        quizId: quiz._id,
        quizTitle: quiz.title,
        score: evaluated.score,
        totalMarks: evaluated.totalMarks,
        percentage: evaluated.percentage,
        passed: evaluated.passed,
        passingPercentage: quiz.passingPercentage,
        totalQuestions: evaluated.totalQuestions,
        correctAnswers: evaluated.correctAnswers,
        incorrectAnswers: evaluated.incorrectAnswers,
        unansweredQuestions: evaluated.unansweredQuestions,
        timeTaken: evaluated.timeTaken,
        status: evaluated.status,
        submittedAt: evaluated.submittedAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/attempts/my-results
 * Lists all completed attempts for the logged-in student.
 */
const getMyResults = async (req, res, next) => {
  try {
    const attempts = await QuizAttempt.find({
      studentId: req.user._id,
      status: { $in: ['submitted', 'timed_out'] },
    })
      .populate('quizId', 'title category difficulty duration passingPercentage totalMarks')
      .sort({ submittedAt: -1 });

    res.json({
      success: true,
      count: attempts.length,
      results: attempts,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/attempts/dashboard
 * Computes dashboard metrics and recent activity for the logged-in student.
 */
const getStudentDashboard = async (req, res, next) => {
  try {
    const [completedAttempts, availableQuizzesCount, inProgressCount] = await Promise.all([
      QuizAttempt.find({
        studentId: req.user._id,
        status: { $in: ['submitted', 'timed_out'] },
      })
        .populate('quizId', 'title category difficulty duration passingPercentage')
        .sort({ submittedAt: -1 }),
      Quiz.countDocuments({ isPublished: true }),
      QuizAttempt.countDocuments({ studentId: req.user._id, status: 'in_progress' }),
    ]);

    const totalAttempts = completedAttempts.length;
    const uniqueQuizIds = new Set(
      completedAttempts.filter((a) => a.quizId).map((a) => String(a.quizId._id))
    );

    const averageScore =
      totalAttempts > 0
        ? Math.round(
            (completedAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) /
              totalAttempts) *
              10
          ) / 10
        : 0;

    const passedCount = completedAttempts.filter((a) => a.passed).length;
    const passRate =
      totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0;

    const bestScore =
      totalAttempts > 0
        ? Math.max(...completedAttempts.map((a) => a.percentage || 0))
        : 0;

    // Category performance breakdown
    const categoryMap = new Map();
    for (const attempt of completedAttempts) {
      const cat = attempt.quizId?.category || 'General';
      if (!categoryMap.has(cat)) {
        categoryMap.set(cat, { category: cat, attempts: 0, totalPercentage: 0 });
      }
      const entry = categoryMap.get(cat);
      entry.attempts += 1;
      entry.totalPercentage += attempt.percentage || 0;
    }

    const categoryBreakdown = Array.from(categoryMap.values()).map((entry) => ({
      category: entry.category,
      attempts: entry.attempts,
      averagePercentage: Math.round((entry.totalPercentage / entry.attempts) * 10) / 10,
    }));

    res.json({
      success: true,
      stats: {
        totalAttempts,
        completedUniqueQuizzes: uniqueQuizIds.size,
        availableQuizzes: availableQuizzesCount,
        inProgressCount,
        averageScore,
        passRate,
        bestScore,
      },
      recentAttempts: completedAttempts.slice(0, 6),
      categoryBreakdown,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/attempts/:id
 * Returns full detailed answer review ONLY after submission.
 * Never reveals correct answers if the attempt is still in_progress.
 */
const getAttemptById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid attempt ID.', 400);
    }

    const attempt = await QuizAttempt.findById(id)
      .populate('studentId', 'name email institution')
      .populate('quizId');

    if (!attempt) {
      throw new AppError('Quiz attempt not found.', 404);
    }

    const isOwner = String(attempt.studentId._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      throw new AppError('You do not have access to this attempt.', 403);
    }

    if (attempt.status === 'in_progress') {
      return res.status(400).json({
        success: false,
        message: 'This quiz attempt is still in progress. Submit it before viewing results.',
      });
    }

    const quiz = attempt.quizId;
    if (!quiz) {
      throw new AppError('Quiz data for this attempt is no longer available.', 404);
    }

    const answerLookup = new Map(
      (attempt.answers || []).map((a) => [String(a.questionId), a.selectedOption])
    );

    const review = quiz.questions.map((q) => {
      const selectedOption = answerLookup.has(String(q._id))
        ? answerLookup.get(String(q._id))
        : null;
      const isCorrect =
        selectedOption !== null && selectedOption === q.correctAnswer;

      return {
        _id: q._id,
        questionText: q.questionText,
        options: q.options,
        selectedOption,
        correctAnswer: q.correctAnswer,
        isCorrect,
        isUnanswered: selectedOption === null || selectedOption === undefined,
        marks: q.marks,
        earnedMarks: isCorrect ? q.marks : 0,
        explanation: q.explanation || '',
      };
    });

    res.json({
      success: true,
      attempt: {
        _id: attempt._id,
        student: attempt.studentId,
        quiz: {
          _id: quiz._id,
          title: quiz.title,
          description: quiz.description,
          category: quiz.category,
          difficulty: quiz.difficulty,
          duration: quiz.duration,
          passingPercentage: quiz.passingPercentage,
        },
        score: attempt.score,
        totalMarks: attempt.totalMarks,
        percentage: attempt.percentage,
        passed: attempt.passed,
        totalQuestions: attempt.totalQuestions,
        correctAnswers: attempt.correctAnswers,
        incorrectAnswers: attempt.incorrectAnswers,
        unansweredQuestions: attempt.unansweredQuestions,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        timeTaken: attempt.timeTaken,
        status: attempt.status,
      },
      review,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  startAttempt,
  saveProgress,
  submitAttempt,
  getMyResults,
  getStudentDashboard,
  getAttemptById,
};
