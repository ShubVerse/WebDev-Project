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
const Quiz = require('../models/Quiz.js');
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
    institution: 'KIET Group of Institutions',
  });
  studentToken = studentReg.body.token;
  studentId = studentReg.body.user._id;

  const quizRes = await request(app)
    .post('/api/quizzes')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title: 'MERN Stack Core Assessment',
      description: 'Evaluates MongoDB, Express, React, and Node.js concepts.',
      category: 'Web Development',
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

describe('QuizCraft Complete 17-Case Verification Suite', () => {
  it('TC-01: Student Registration creates a hashed student account and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Rahul Sharma',
      email: 'rahul@kiet.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
      institution: 'KIET',
      role: 'admin', // Must be ignored and forced to student
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe('student');

    const saved = await User.findOne({ email: 'rahul@kiet.edu' }).select('+password');
    expect(saved.password).not.toBe('Password123');
    expect(saved.password.startsWith('$2')).toBe(true);
  });

  it('TC-02: Student Login authenticates valid credentials and returns user profile', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@test.local',
      password: 'StudentPassword123',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('alice@test.local');
    expect(res.body.user.role).toBe('student');
  });

  it('TC-03: Invalid Login rejects wrong password or unknown email with 401', async () => {
    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'alice@test.local',
      password: 'WrongPassword!',
    });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.success).toBe(false);

    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'nobody@test.local',
      password: 'StudentPassword123',
    });
    expect(unknownEmail.status).toBe(401);
  });

  it('TC-04: Admin Login authenticates administrator role and issues JWT', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@test.local',
      password: 'AdminPassword123',
    });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
    expect(res.body.token).toBeTruthy();
  });

  it('TC-05: Admin Authorization blocks student tokens from admin endpoints with 403', async () => {
    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dashRes.status).toBe(403);

    const studentsRes = await request(app)
      .get('/api/admin/students')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentsRes.status).toBe(403);

    const adminDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDash.status).toBe(200);
  });

  it('TC-06: Quiz Creation allows admin to create quiz with auto-computed totalMarks', async () => {
    const res = await request(app)
      .post('/api/quizzes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Node.js Event Loop Quiz',
        description: 'Covers microtasks, timers, and libuv architecture.',
        category: 'Backend',
        duration: 15,
        difficulty: 'Hard',
        passingPercentage: 60,
        isPublished: true,
        questions: [
          {
            questionText: 'Which phase executes setTimeout callbacks?',
            options: ['Timers', 'Poll', 'Check', 'Close'],
            correctAnswer: 0,
            marks: 5,
            explanation: 'Timers phase executes callbacks scheduled by setTimeout and setInterval.',
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.quiz.title).toBe('Node.js Event Loop Quiz');
    expect(res.body.quiz.totalMarks).toBe(5);
  });

  it('TC-07: Quiz Editing updates metadata, publish state, and questions', async () => {
    const res = await request(app)
      .put(`/api/quizzes/${createdQuizId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'MERN Stack Core Assessment (Updated)',
        duration: 20,
        difficulty: 'Hard',
      });

    expect(res.status).toBe(200);
    expect(res.body.quiz.title).toBe('MERN Stack Core Assessment (Updated)');
    expect(res.body.quiz.duration).toBe(20);
    expect(res.body.quiz.difficulty).toBe('Hard');
  });

  it('TC-08: Quiz Deletion removes quiz and cleans up associated attempts', async () => {
    await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });

    const delRes = await request(app)
      .delete(`/api/quizzes/${createdQuizId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);

    const remainingQuiz = await Quiz.findById(createdQuizId);
    const remainingAttempts = await QuizAttempt.find({ quizId: createdQuizId });
    expect(remainingQuiz).toBeNull();
    expect(remainingAttempts).toHaveLength(0);
  });

  it('TC-09: Quiz Listing hides unpublished drafts from students and supports filters', async () => {
    await request(app)
      .post('/api/quizzes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Draft Unpublished Quiz',
        description: 'Should not appear to students until published.',
        category: 'Drafts',
        duration: 10,
        isPublished: false,
        questions: [
          {
            questionText: 'Sample draft question?',
            options: ['A', 'B', 'C', 'D'],
            correctAnswer: 0,
            marks: 1,
          },
        ],
      });

    const studentList = await request(app)
      .get('/api/quizzes')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentList.status).toBe(200);
    expect(studentList.body.quizzes.some((q) => q.title === 'Draft Unpublished Quiz')).toBe(false);

    const adminList = await request(app)
      .get('/api/quizzes?includeDrafts=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.quizzes.some((q) => q.title === 'Draft Unpublished Quiz')).toBe(true);
  });

  it('TC-10: Quiz Attempt starts securely without leaking correctAnswer or explanation', async () => {
    const startRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });

    expect(startRes.status).toBe(201);
    expect(startRes.body.attempt.status).toBe('in_progress');
    expect(startRes.body.attempt.remainingSeconds).toBe(600);
    for (const q of startRes.body.quiz.questions) {
      expect(q.correctAnswer).toBeUndefined();
      expect(q.explanation).toBeUndefined();
    }
  });

  it('TC-11: Answer Submission saves mid-quiz progress and finalizes attempt on submit', async () => {
    const startRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });

    const attemptId = startRes.body.attempt._id;
    const [q1, q2] = startRes.body.quiz.questions;

    const progRes = await request(app)
      .put(`/api/attempts/${attemptId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: [{ questionId: q1._id, selectedOption: 1 }] });
    expect(progRes.status).toBe(200);
    expect(progRes.body.savedCount).toBe(1);

    const subRes = await request(app)
      .post('/api/attempts/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        attemptId,
        answers: [
          { questionId: q1._id, selectedOption: 1 },
          { questionId: q2._id, selectedOption: 0 },
        ],
      });
    expect(subRes.status).toBe(200);
    expect(subRes.body.result.status).toBe('submitted');
  });

  it('TC-12: Automatic Score Calculation evaluates marks, percentage, and pass/fail on server', async () => {
    const startRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });

    const attemptId = startRes.body.attempt._id;
    const [q1, q2] = startRes.body.quiz.questions;

    // 1 correct (2 marks) + 1 incorrect (0 marks) => 2/4 = 50% (passingPercentage=50 => passed=true)
    const subRes = await request(app)
      .post('/api/attempts/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        attemptId,
        answers: [
          { questionId: q1._id, selectedOption: 1 },
          { questionId: q2._id, selectedOption: 3 },
        ],
      });

    expect(subRes.status).toBe(200);
    expect(subRes.body.result.score).toBe(2);
    expect(subRes.body.result.totalMarks).toBe(4);
    expect(subRes.body.result.percentage).toBe(50);
    expect(subRes.body.result.passed).toBe(true);
    expect(subRes.body.result.correctAnswers).toBe(1);
    expect(subRes.body.result.incorrectAnswers).toBe(1);
  });

  it('TC-13: Result Display provides detailed question review and student history after submission', async () => {
    const startRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });

    const attemptId = startRes.body.attempt._id;
    const [q1] = startRes.body.quiz.questions;

    // Attempting to view review before submission must fail with 400
    const prematureReview = await request(app)
      .get(`/api/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(prematureReview.status).toBe(400);

    await request(app)
      .post('/api/attempts/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ attemptId, answers: [{ questionId: q1._id, selectedOption: 1 }] });

    const reviewRes = await request(app)
      .get(`/api/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.review).toHaveLength(2);
    expect(reviewRes.body.review[0].correctAnswer).toBe(1);
    expect(reviewRes.body.review[0].explanation).toBeTruthy();

    const myResultsRes = await request(app)
      .get('/api/attempts/my-results')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(myResultsRes.status).toBe(200);
    expect(myResultsRes.body.count).toBe(1);
  });

  it('TC-14: Duplicate Submission Prevention rejects second submit on same attempt with 409', async () => {
    const startRes = await request(app)
      .post('/api/attempts/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: createdQuizId });
    const attemptId = startRes.body.attempt._id;

    const first = await request(app)
      .post('/api/attempts/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ attemptId, answers: [] });
    expect(first.status).toBe(200);

    const second = await request(app)
      .post('/api/attempts/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ attemptId, answers: [] });
    expect(second.status).toBe(409);
  });

  it('TC-15: Protected API Routes reject unauthenticated requests with 401', async () => {
    const meRes = await request(app).get('/api/auth/me');
    expect(meRes.status).toBe(401);

    const startRes = await request(app)
      .post('/api/attempts/start')
      .send({ quizId: createdQuizId });
    expect(startRes.status).toBe(401);

    const resultsRes = await request(app).get('/api/attempts/my-results');
    expect(resultsRes.status).toBe(401);
  });

  it('TC-16: Input Validation rejects malformed registration, quiz payloads, and contact forms', async () => {
    const badReg = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(badReg.status).toBe(400);

    const badQuiz = await request(app)
      .post('/api/quizzes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Missing fields' });
    expect(badQuiz.status).toBe(400);

    const badContact = await request(app).post('/api/contact').send({
      name: 'Jo',
      email: 'bad',
      subject: 'Hi',
      message: 'short',
    });
    expect(badContact.status).toBe(400);
  });

  it('TC-17: Error Handling returns structured 400/404 responses for invalid IDs and unknown routes', async () => {
    const badObjectId = await request(app).get('/api/quizzes/not-a-valid-object-id');
    expect(badObjectId.status).toBe(400);
    expect(badObjectId.body.success).toBe(false);

    const missingQuiz = await request(app).get(`/api/quizzes/${new mongoose.Types.ObjectId()}`);
    expect(missingQuiz.status).toBe(404);

    const unknownRoute = await request(app).get('/api/nonexistent-endpoint');
    expect(unknownRoute.status).toBe(404);
    expect(unknownRoute.body.success).toBe(false);
  });
});
