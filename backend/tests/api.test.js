import { createRequire } from 'module';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_for_vitest_suite_12345';

const require = createRequire(import.meta.url);
const app = require('../app.js');
const User = require('../models/User.js');
const QuizAttempt = require('../models/QuizAttempt.js');

let mongoServer;
let adminToken;
let studentToken;
let studentId;
let createdQuizId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }

  await User.create({
    name: 'Test Admin',
    email: 'admin@test.local',
    password: 'AdminPassword123',
    role: 'admin',
  });

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.local', password: 'AdminPassword123' });
  adminToken = adminLogin.body.token;

  const studentReg = await request(app).post('/api/auth/register').send({
    name: 'Alice Student',
    email: 'alice@test.local',
    password: 'StudentPassword123',
    confirmPassword: 'StudentPassword123',
    institution: 'Tech Institute',
  });
  studentToken = studentReg.body.token;
  studentId = studentReg.body.user._id;

  const quizRes = await request(app)
    .post('/api/quizzes')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title: 'Vitest Security Quiz',
      description: 'Verifies server-side scoring, RBAC, and answer protection.',
      category: 'Testing',
      duration: 10,
      difficulty: 'Medium',
      passingPercentage: 50,
      isPublished: true,
      questions: [
        {
          questionText: 'Which HTTP status code means Unauthorized?',
          options: ['200', '401', '404', '500'],
          correctAnswer: 1,
          marks: 2,
          explanation: '401 indicates missing or invalid authentication.',
        },
        {
          questionText: 'Which status code prevents duplicate submission conflicts?',
          options: ['409', '201', '302', '418'],
          correctAnswer: 0,
          marks: 2,
          explanation: '409 Conflict indicates resource state conflict.',
        },
      ],
    });
  createdQuizId = quizRes.body.quiz._id;
});

describe('Online Quiz API Integration Tests', () => {
  it('enforces role-based authorization on admin routes and quiz creation', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(403);

    const createRes = await request(app)
      .post('/api/quizzes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Unauthorized Quiz',
        description: 'Should not be allowed',
        category: 'Security',
        duration: 5,
      });
    expect(createRes.status).toBe(403);
  });

  it('never leaks correctAnswer or explanation to students before submission', async () => {
    const quizRes = await request(app)
      .get(`/api/quizzes/${createdQuizId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(quizRes.status).toBe(200);
    for (const q of quizRes.body.quiz.questions) {
      expect(q.correctAnswer).toBeUndefined();
      expect(q.explanation).toBeUndefined();
    }

    const startRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });

    expect(startRes.status).toBe(201);
    for (const q of startRes.body.quiz.questions) {
      expect(q.correctAnswer).toBeUndefined();
      expect(q.explanation).toBeUndefined();
    }
  });

  it('calculates scores on the server, prevents duplicate submissions, and reveals review after submission', async () => {
    const startRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });

    const attemptId = startRes.body.attempt._id;
    const [q1, q2] = startRes.body.quiz.questions;

    // Save partial progress first
    const progressRes = await request(app)
      .put(`/api/attempts/${attemptId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: [{ questionId: q1._id, selectedOption: 1 }] });
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.savedCount).toBe(1);

    // Resuming active attempt returns saved answers
    const resumeRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.resumed).toBe(true);
    expect(resumeRes.body.attempt.answers[0].selectedOption).toBe(1);

    // Submit with 1 correct (q1=1) and 1 incorrect (q2=2)
    const submitRes = await request(app)
      .post('/api/attempts/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        attemptId,
        answers: [
          { questionId: q1._id, selectedOption: 1 },
          { questionId: q2._id, selectedOption: 2 },
        ],
      });

    expect(submitRes.status).toBe(200);
    expect(submitRes.body.result.score).toBe(2);
    expect(submitRes.body.result.totalMarks).toBe(4);
    expect(submitRes.body.result.percentage).toBe(50);
    expect(submitRes.body.result.passed).toBe(true);
    expect(submitRes.body.result.correctAnswers).toBe(1);
    expect(submitRes.body.result.incorrectAnswers).toBe(1);
    expect(submitRes.body.result.unansweredQuestions).toBe(0);

    // Duplicate submission must be rejected with 409
    const duplicateRes = await request(app)
      .post('/api/attempts/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ attemptId, answers: [] });
    expect(duplicateRes.status).toBe(409);

    // Review endpoint now returns explanations and correctAnswer
    const reviewRes = await request(app)
      .get(`/api/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.review).toHaveLength(2);
    expect(reviewRes.body.review[0].correctAnswer).toBe(1);
    expect(reviewRes.body.review[0].isCorrect).toBe(true);
    expect(reviewRes.body.review[1].isCorrect).toBe(false);

    // Student dashboard reflects attempt stats
    const dashRes = await request(app)
      .get('/api/attempts/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.stats.totalAttempts).toBe(1);
    expect(dashRes.body.stats.averageScore).toBe(50);
  });

  it('auto-marks timed out submissions and supports admin question management & analytics', async () => {
    // Add a question via admin question endpoint
    const addQ = await request(app)
      .post(`/api/quizzes/${createdQuizId}/questions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        questionText: 'What does JWT stand for?',
        options: ['JSON Web Token', 'Java Web Tool', 'Joint Wire Transfer', 'JS Window Type'],
        correctAnswer: 0,
        marks: 4,
        explanation: 'JWT stands for JSON Web Token.',
      });
    expect(addQ.status).toBe(201);
    expect(addQ.body.quiz.questions).toHaveLength(3);
    expect(addQ.body.quiz.totalMarks).toBe(8);

    // Start attempt and simulate expiration
    const startRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });
    const attemptId = startRes.body.attempt._id;

    await QuizAttempt.findByIdAndUpdate(attemptId, {
      expiresAt: new Date(Date.now() - 15000),
    });

    const submitRes = await request(app)
      .post('/api/attempts/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ attemptId, answers: [], timedOut: true });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.result.status).toBe('timed_out');

    // Admin analytics endpoints
    const adminDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDash.status).toBe(200);
    expect(adminDash.body.stats.totalStudents).toBe(1);
    expect(adminDash.body.stats.totalAttempts).toBe(1);

    const studentsRes = await request(app)
      .get('/api/admin/students')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(studentsRes.status).toBe(200);
    expect(studentsRes.body.students[0].attemptsCount).toBe(1);

    const studentDetail = await request(app)
      .get(`/api/admin/students/${studentId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(studentDetail.status).toBe(200);
    expect(studentDetail.body.attempts).toHaveLength(1);

    const allResults = await request(app)
      .get('/api/admin/results')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allResults.status).toBe(200);
    expect(allResults.body.count).toBe(1);
  });

  it('rejects registration with role escalation, updates profile, and validates contact form', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@test.local',
      password: 'Password123',
      role: 'admin',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('student');

    const profileRes = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Alice Updated', bio: 'CS Major' });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.name).toBe('Alice Updated');

    const contactRes = await request(app).post('/api/contact').send({
      name: 'John Doe',
      email: 'john@example.com',
      subject: 'Platform Question',
      message: 'How do institutions onboard multiple instructors?',
    });
    expect(contactRes.status).toBe(201);
  });
});
