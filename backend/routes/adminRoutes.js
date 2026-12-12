const express = require('express');
const {
  getDashboard,
  getStudents,
  getStudentById,
  getAllResults,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/students', getStudents);
router.get('/students/:id', getStudentById);
router.get('/results', getAllResults);

module.exports = router;
