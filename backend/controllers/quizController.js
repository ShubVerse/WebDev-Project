const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { AppError } = require('../middleware/errorHandler');
const { sanitizeQuizForStudent, summarizeQuiz } = require('../utils/quizSanitizer');
const { isValidObjectId, validateQuestionPayload } = require('../utils/validation');

/**
 * GET /api/quizzes
 * Public/Student: returns published quizzes (without correct answers).
 * Admin (when scope=all or authenticated admin): returns all quizzes including drafts.
 */
const getQuizzes = async (req, res, next) => {
  try {
    const { category, difficulty, search, includeDrafts } = req.query;
    const isAdmin = req.user && req.user.role === 'admin';

    const filter = {};
    if (!(isAdmin && includeDrafts === 'true')) {
      filter.isPublished = true;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (difficulty && difficulty !== 'All') {
      filter.difficulty = difficulty;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const quizzes = await Quiz.find(filter)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    // Also include category list for filters
    const categoryFilter = isAdmin && includeDrafts === 'true' ? {} : { isPublished: true };
    const categories = await Quiz.distinct('category', categoryFilter);

    res.json({
      success: true,
      count: quizzes.length,
      categories: categories.sort(),
      quizzes: quizzes.map((q) => summarizeQuiz(q)),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/quizzes/:id
 * Admins receive the full quiz (including correct answers and explanations).
 * Students/guests receive sanitized published quizzes WITHOUT correct answers or explanations.
 */
const getQuizById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid quiz ID.', 400);
    }

    const quiz = await Quiz.findById(id).populate('createdBy', 'name email');
    if (!quiz) {
      throw new AppError('Quiz not found.', 404);
    }

    const isAdmin = req.user && req.user.role === 'admin';
    if (!quiz.isPublished && !isAdmin) {
      throw new AppError('Quiz not found or not published yet.', 404);
    }

    res.json({
      success: true,
      quiz: isAdmin ? quiz : sanitizeQuizForStudent(quiz),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/quizzes (Admin only)
 */
const createQuiz = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      duration,
      difficulty,
      passingPercentage,
      questions = [],
      isPublished = false,
    } = req.body;

    if (!title || !description || !category || !duration) {
      throw new AppError('Title, description, category, and duration are required.', 400);
    }

    if (!Array.isArray(questions)) {
      throw new AppError('Questions must be an array.', 400);
    }

    for (let i = 0; i < questions.length; i += 1) {
      const validationErr = validateQuestionPayload(questions[i]);
      if (validationErr) {
        throw new AppError(`Question ${i + 1}: ${validationErr}`, 400);
      }
    }

    const quiz = await Quiz.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      duration: Number(duration),
      difficulty: difficulty || 'Medium',
      passingPercentage: passingPercentage !== undefined ? Number(passingPercentage) : 60,
      questions: questions.map((q) => ({
        questionText: q.questionText.trim(),
        options: q.options.map((o) => o.trim()),
        correctAnswer: Number(q.correctAnswer),
        marks: q.marks !== undefined ? Number(q.marks) : 1,
        explanation: q.explanation ? q.explanation.trim() : '',
      })),
      isPublished: Boolean(isPublished) && questions.length > 0,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully.',
      quiz,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/quizzes/:id (Admin only)
 */
const updateQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid quiz ID.', 400);
    }

    const quiz = await Quiz.findById(id);
    if (!quiz) {
      throw new AppError('Quiz not found.', 404);
    }

    const {
      title,
      description,
      category,
      duration,
      difficulty,
      passingPercentage,
      questions,
      isPublished,
    } = req.body;

    if (title !== undefined) quiz.title = title.trim();
    if (description !== undefined) quiz.description = description.trim();
    if (category !== undefined) quiz.category = category.trim();
    if (duration !== undefined) quiz.duration = Number(duration);
    if (difficulty !== undefined) quiz.difficulty = difficulty;
    if (passingPercentage !== undefined) quiz.passingPercentage = Number(passingPercentage);

    if (questions !== undefined) {
      if (!Array.isArray(questions)) {
        throw new AppError('Questions must be an array.', 400);
      }
      for (let i = 0; i < questions.length; i += 1) {
        const validationErr = validateQuestionPayload(questions[i]);
        if (validationErr) {
          throw new AppError(`Question ${i + 1}: ${validationErr}`, 400);
        }
      }
      quiz.questions = questions.map((q) => ({
        ...(q._id && isValidObjectId(q._id) ? { _id: q._id } : {}),
        questionText: q.questionText.trim(),
        options: q.options.map((o) => o.trim()),
        correctAnswer: Number(q.correctAnswer),
        marks: q.marks !== undefined ? Number(q.marks) : 1,
        explanation: q.explanation ? q.explanation.trim() : '',
      }));
    }

    if (isPublished !== undefined) {
      if (Boolean(isPublished) && quiz.questions.length === 0) {
        throw new AppError('Cannot publish a quiz that has zero questions.', 400);
      }
      quiz.isPublished = Boolean(isPublished);
    }

    await quiz.save();

    res.json({
      success: true,
      message: 'Quiz updated successfully.',
      quiz,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/quizzes/:id (Admin only)
 */
const deleteQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid quiz ID.', 400);
    }

    const quiz = await Quiz.findByIdAndDelete(id);
    if (!quiz) {
      throw new AppError('Quiz not found.', 404);
    }

    await QuizAttempt.deleteMany({ quizId: id });

    res.json({
      success: true,
      message: 'Quiz and associated attempts deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/quizzes/:id/questions (Admin only)
 */
const addQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid quiz ID.', 400);
    }

    const validationErr = validateQuestionPayload(req.body);
    if (validationErr) {
      throw new AppError(validationErr, 400);
    }

    const quiz = await Quiz.findById(id);
    if (!quiz) {
      throw new AppError('Quiz not found.', 404);
    }

    quiz.questions.push({
      questionText: req.body.questionText.trim(),
      options: req.body.options.map((o) => o.trim()),
      correctAnswer: Number(req.body.correctAnswer),
      marks: req.body.marks !== undefined ? Number(req.body.marks) : 1,
      explanation: req.body.explanation ? req.body.explanation.trim() : '',
    });

    await quiz.save();

    res.status(201).json({
      success: true,
      message: 'Question added successfully.',
      quiz,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/quizzes/:id/questions/:questionId (Admin only)
 */
const updateQuestion = async (req, res, next) => {
  try {
    const { id, questionId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(questionId)) {
      throw new AppError('Invalid identifier.', 400);
    }

    const validationErr = validateQuestionPayload(req.body);
    if (validationErr) {
      throw new AppError(validationErr, 400);
    }

    const quiz = await Quiz.findById(id);
    if (!quiz) {
      throw new AppError('Quiz not found.', 404);
    }

    const question = quiz.questions.id(questionId);
    if (!question) {
      throw new AppError('Question not found.', 404);
    }

    question.questionText = req.body.questionText.trim();
    question.options = req.body.options.map((o) => o.trim());
    question.correctAnswer = Number(req.body.correctAnswer);
    question.marks = req.body.marks !== undefined ? Number(req.body.marks) : 1;
    question.explanation = req.body.explanation ? req.body.explanation.trim() : '';

    await quiz.save();

    res.json({
      success: true,
      message: 'Question updated successfully.',
      quiz,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/quizzes/:id/questions/:questionId (Admin only)
 */
const deleteQuestion = async (req, res, next) => {
  try {
    const { id, questionId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(questionId)) {
      throw new AppError('Invalid identifier.', 400);
    }

    const quiz = await Quiz.findById(id);
    if (!quiz) {
      throw new AppError('Quiz not found.', 404);
    }

    const question = quiz.questions.id(questionId);
    if (!question) {
      throw new AppError('Question not found.', 404);
    }

    question.deleteOne();
    if (quiz.questions.length === 0) {
      quiz.isPublished = false;
    }

    await quiz.save();

    res.json({
      success: true,
      message: 'Question deleted successfully.',
      quiz,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  addQuestion,
  updateQuestion,
  deleteQuestion,
};
