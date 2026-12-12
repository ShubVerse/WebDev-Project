const express = require('express');
const {
  startAttempt,
  saveProgress,
  submitAttempt,
  getMyResults,
  getStudentDashboard,
  getAttemptById,
} = require('../controllers/attemptController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/start', startAttempt);
router.put('/:id/progress', saveProgress);
router.post('/submit', submitAttempt);
router.get('/my-results', getMyResults);
router.get('/dashboard', getStudentDashboard);
router.get('/:id', getAttemptById);

module.exports = router;
