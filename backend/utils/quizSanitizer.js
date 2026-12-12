/**
 * Sanitizes a Quiz document before sending to students or public users.
 * Strips correctAnswer and explanation from all questions so answers are never leaked prematurely.
 */
const sanitizeQuizForStudent = (quizDoc) => {
  const quiz = quizDoc.toObject ? quizDoc.toObject() : { ...quizDoc };
  return {
    _id: quiz._id,
    title: quiz.title,
    description: quiz.description,
    category: quiz.category,
    duration: quiz.duration,
    difficulty: quiz.difficulty,
    totalMarks: quiz.totalMarks,
    passingPercentage: quiz.passingPercentage,
    isPublished: quiz.isPublished,
    questionCount: Array.isArray(quiz.questions) ? quiz.questions.length : 0,
    createdBy: quiz.createdBy,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
    questions: (quiz.questions || []).map((q) => ({
      _id: q._id,
      questionText: q.questionText,
      options: q.options,
      marks: q.marks,
    })),
  };
};

/**
 * Strips questions completely when returning quiz summary cards.
 */
const summarizeQuiz = (quizDoc) => {
  const quiz = quizDoc.toObject ? quizDoc.toObject() : { ...quizDoc };
  return {
    _id: quiz._id,
    title: quiz.title,
    description: quiz.description,
    category: quiz.category,
    duration: quiz.duration,
    difficulty: quiz.difficulty,
    totalMarks: quiz.totalMarks,
    passingPercentage: quiz.passingPercentage,
    isPublished: quiz.isPublished,
    questionCount: Array.isArray(quiz.questions) ? quiz.questions.length : 0,
    createdBy: quiz.createdBy,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
  };
};

module.exports = { sanitizeQuizForStudent, summarizeQuiz };
