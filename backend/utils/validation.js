const mongoose = require('mongoose');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const isValidEmail = (email) =>
  typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const validateQuestionPayload = (q) => {
  if (!q || typeof q !== 'object') return 'Question data must be an object.';
  if (typeof q.questionText !== 'string' || q.questionText.trim().length < 5) {
    return 'Question text must be at least 5 characters.';
  }
  if (
    !Array.isArray(q.options) ||
    q.options.length !== 4 ||
    q.options.some((opt) => typeof opt !== 'string' || opt.trim().length === 0)
  ) {
    return 'Each question must contain exactly 4 non-empty options.';
  }
  const idx = Number(q.correctAnswer);
  if (!Number.isInteger(idx) || idx < 0 || idx > 3) {
    return 'Correct answer must be an option index from 0 to 3.';
  }
  if (q.marks !== undefined && (Number(q.marks) < 1 || Number(q.marks) > 100)) {
    return 'Question marks must be between 1 and 100.';
  }
  return null;
};

module.exports = { isValidObjectId, isValidEmail, validateQuestionPayload };
