const express = require('express');
const {
  getQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  addQuestion,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/quizController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, getQuizzes);
router.get('/:id', optionalAuth, getQuizById);

router.post('/', protect, authorize('admin'), createQuiz);
router.put('/:id', protect, authorize('admin'), updateQuiz);
router.delete('/:id', protect, authorize('admin'), deleteQuiz);

router.post('/:id/questions', protect, authorize('admin'), addQuestion);
router.put('/:id/questions/:questionId', protect, authorize('admin'), updateQuestion);
router.delete('/:id/questions/:questionId', protect, authorize('admin'), deleteQuestion);

module.exports = router;
