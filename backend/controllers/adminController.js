const User = require('../models/User');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { AppError } = require('../middleware/errorHandler');
const { isValidObjectId } = require('../utils/validation');

/**
 * GET /api/admin/dashboard
 * Aggregated platform metrics for the Admin Overview page.
 */
const getDashboard = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalQuizzes,
      publishedQuizzes,
      completedAttempts,
      recentAttempts,
      quizzesByCategory,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Quiz.countDocuments(),
      Quiz.countDocuments({ isPublished: true }),
      QuizAttempt.find({ status: { $in: ['submitted', 'timed_out'] } }).select(
        'percentage passed'
      ),
      QuizAttempt.find({ status: { $in: ['submitted', 'timed_out'] } })
        .populate('studentId', 'name email')
        .populate('quizId', 'title category difficulty')
        .sort({ submittedAt: -1 })
        .limit(8),
      Quiz.aggregate([
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            published: { $sum: { $cond: ['$isPublished', 1, 0] } },
          },
        },
        { $sort: { count: -1 } },
      ]),
    ]);

    const totalAttempts = completedAttempts.length;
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

    res.json({
      success: true,
      stats: {
        totalStudents,
        totalQuizzes,
        publishedQuizzes,
        draftQuizzes: totalQuizzes - publishedQuizzes,
        totalAttempts,
        averageScore,
        passRate,
      },
      recentAttempts,
      quizzesByCategory: quizzesByCategory.map((c) => ({
        category: c._id,
        count: c.count,
        published: c.published,
      })),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/students
 * Lists all registered students along with their quiz activity summary.
 */
const getStudents = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = { role: 'student' };
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { institution: regex }];
    }

    const students = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const attemptStats = await QuizAttempt.aggregate([
      { $match: { status: { $in: ['submitted', 'timed_out'] } } },
      {
        $group: {
          _id: '$studentId',
          attemptsCount: { $sum: 1 },
          averageScore: { $avg: '$percentage' },
          passedCount: { $sum: { $cond: ['$passed', 1, 0] } },
          lastAttemptAt: { $max: '$submittedAt' },
        },
      },
    ]);

    const statsMap = new Map(attemptStats.map((s) => [String(s._id), s]));

    const enriched = students.map((student) => {
      const stats = statsMap.get(String(student._id));
      return {
        ...student,
        attemptsCount: stats ? stats.attemptsCount : 0,
        averageScore: stats ? Math.round(stats.averageScore * 10) / 10 : 0,
        passedCount: stats ? stats.passedCount : 0,
        lastAttemptAt: stats ? stats.lastAttemptAt : null,
      };
    });

    res.json({
      success: true,
      count: enriched.length,
      students: enriched,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/students/:id
 * Returns full profile and quiz attempt history for a specific student.
 */
const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid student ID.', 400);
    }

    const student = await User.findOne({ _id: id, role: 'student' }).select('-password');
    if (!student) {
      throw new AppError('Student not found.', 404);
    }

    const attempts = await QuizAttempt.find({
      studentId: id,
      status: { $in: ['submitted', 'timed_out'] },
    })
      .populate('quizId', 'title category difficulty passingPercentage')
      .sort({ submittedAt: -1 });

    res.json({
      success: true,
      student,
      attempts,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/results
 * Returns all completed quiz attempts across students with filtering.
 */
const getAllResults = async (req, res, next) => {
  try {
    const { quizId, passed, search } = req.query;

    const filter = { status: { $in: ['submitted', 'timed_out'] } };
    if (quizId && quizId !== 'All') {
      if (!isValidObjectId(quizId)) {
        throw new AppError('Invalid quiz filter.', 400);
      }
      filter.quizId = quizId;
    }
    if (passed === 'true') filter.passed = true;
    if (passed === 'false') filter.passed = false;

    let attempts = await QuizAttempt.find(filter)
      .populate('studentId', 'name email institution')
      .populate('quizId', 'title category difficulty passingPercentage')
      .sort({ submittedAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      attempts = attempts.filter(
        (a) =>
          a.studentId?.name?.toLowerCase().includes(q) ||
          a.studentId?.email?.toLowerCase().includes(q) ||
          a.quizId?.title?.toLowerCase().includes(q)
      );
    }

    const count = attempts.length;
    const avgPercentage =
      count > 0
        ? Math.round(
            (attempts.reduce((s, a) => s + (a.percentage || 0), 0) / count) * 10
          ) / 10
        : 0;
    const passCount = attempts.filter((a) => a.passed).length;

    res.json({
      success: true,
      count,
      summary: {
        averagePercentage: avgPercentage,
        passRate: count > 0 ? Math.round((passCount / count) * 100) : 0,
        passCount,
        failCount: count - passCount,
      },
      results: attempts,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboard,
  getStudents,
  getStudentById,
  getAllResults,
};
