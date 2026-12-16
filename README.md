<<<<<<< HEAD
# QuizCraft — Online Quiz Application

A full-stack, production-ready Online Quiz Application built with **React.js (Vite)**, **Node.js**, **Express.js**, and **MongoDB Atlas (Mongoose)**. Designed for timed multiple-choice assessments, tamper-proof server-side grading, student performance tracking, and administrative quiz/question management.

---

## Features

### Public Website
- **Landing Page**: Hero section, interactive quiz preview card, platform features, how-it-works guide, quiz categories, benefits, and footer.
- **About Page**: Overview of assessment architecture, grading integrity, and platform purpose.
- **Contact Page**: Validated contact form persisted to MongoDB (`POST /api/contact`).
- **Authentication**: Dedicated Login and Student Registration pages with inline validation and toast notifications.

### Student Portal
- **Dashboard**: KPI metrics (attempted quizzes, available quizzes, average score, pass rate), recent quiz attempts, category performance bars, and quick actions.
- **Explore Quizzes**: Filterable catalog by search query, category, and difficulty (`Easy`, `Medium`, `Hard`).
- **Timed Quiz Runner**:
  - One question at a time with 4 multiple-choice options.
  - Previous/Next buttons and interactive Question Navigator palette (current, answered, unanswered states).
  - Server-synchronized countdown timer (`expiresAt`) with automatic submission at `00:00`.
  - Continuous progress saving (`PUT /api/attempts/:id/progress` + local backup) so page refreshes resume cleanly.
  - Submit confirmation modal and duplicate-submission prevention.
- **Automatic Evaluation & Answer Review**:
  - Server-side score calculation (`score`, `totalMarks`, `percentage`, `passed`, `correctAnswers`, `incorrectAnswers`, `unansweredQuestions`, `timeTaken`).
  - Detailed question-by-question answer review with explanations unlocked only after submission.
- **Profile Management**: Update name, institution, bio, and password.

### Admin Control Center
- **Overview**: Platform-wide student count, quiz counts (published vs. draft), submission volume, pass rate, average score, and recent submissions.
- **Manage Quizzes**: Create, edit, publish/unpublish, and delete quizzes with duration, passing percentage, difficulty, and categories.
- **Manage Questions**: Dedicated question bank manager supporting 4-option MCQs, marks per question, correct answer index, and post-submission explanations.
- **Students Directory**: Search registered students and inspect individual profiles and attempt histories.
- **Results Analytics**: Filter attempts by quiz, outcome (passed/failed), or search query, and inspect full answer breakdowns.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, React Router DOM, Axios, Lucide React, CSS3 Design System |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Express Rate Limit |
| **Database** | MongoDB Atlas, Mongoose ODM |
| **Testing** | Vitest, Supertest, `mongodb-memory-server` |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## Project Structure

```text
online-quiz-application/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── attemptController.js
│   │   ├── authController.js
│   │   ├── contactController.js
│   │   └── quizController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── rateLimiter.js
│   ├── models/
│   │   ├── ContactMessage.js
│   │   ├── Quiz.js
│   │   ├── QuizAttempt.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── attemptRoutes.js
│   │   ├── authRoutes.js
│   │   ├── contactRoutes.js
│   │   └── quizRoutes.js
│   ├── tests/
│   │   └── api.test.js
│   ├── utils/
│   │   ├── initAdmin.js
│   │   ├── quizSanitizer.js
│   │   ├── seed.js
│   │   └── validation.js
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── public/
│   │   │   └── student/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── .env.example
├── render.yaml
├── .env.example
├── .gitignore
└── README.md
```

---

## Local Installation & Setup

### Prerequisites
- Node.js `>= 18.0.0`
- npm `>= 9.0.0`
- A MongoDB Atlas cluster connection string (or local MongoDB instance)

### 1. Configure Environment Variables

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/online_quiz?retryWrites=true&w=majority
JWT_SECRET=your_64_char_random_secret_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Required only when running `npm run init-admin` or `npm run seed`
ADMIN_NAME=Platform Administrator
ADMIN_EMAIL=admin@quizcraft.app
ADMIN_PASSWORD=ChangeMeStrongPassword!123
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install & Run Backend

```bash
cd backend
npm install
npm run seed      # Optional: creates env-configured admin + 4 sample quizzes
npm run dev       # Starts Express API on http://localhost:5000
```

To provision or update an administrator account securely without seeding sample quizzes:
```bash
cd backend
npm run init-admin
```

### 3. Run Backend Integration Tests

```bash
cd backend
npm test
```

### 4. Install & Run Frontend

```bash
cd frontend
npm install
npm run dev       # Starts Vite dev server on http://localhost:5173
```

---

## REST API Reference

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new student account |
| `POST` | `/api/auth/login` | Public | Authenticate student or admin and issue JWT |
| `GET` | `/api/auth/me` | Protected | Fetch authenticated user profile |
| `PUT` | `/api/auth/me` | Protected | Update profile details or password |

### Quizzes
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/quizzes` | Public / Auth | List published quizzes (admins can pass `?includeDrafts=true`) |
| `GET` | `/api/quizzes/:id` | Public / Auth | Fetch quiz details (`correctAnswer` & `explanation` stripped for non-admins) |
| `POST` | `/api/quizzes` | Admin | Create a new quiz |
| `PUT` | `/api/quizzes/:id` | Admin | Update quiz metadata, questions, or publish state |
| `DELETE` | `/api/quizzes/:id` | Admin | Delete quiz and its attempt history |
| `POST` | `/api/quizzes/:id/questions` | Admin | Add an MCQ question to a quiz |
| `PUT` | `/api/quizzes/:id/questions/:questionId` | Admin | Update a specific question |
| `DELETE` | `/api/quizzes/:id/questions/:questionId` | Admin | Remove a question from a quiz |

### Quiz Attempts & Evaluation
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/attempts/start` | Protected | Start a new quiz attempt or resume active attempt |
| `PUT` | `/api/attempts/:id/progress` | Protected | Save in-progress selected options |
| `POST` | `/api/attempts/submit` | Protected | Evaluate and finalize attempt strictly on the backend |
| `GET` | `/api/attempts/dashboard` | Protected | Fetch student dashboard KPIs and category breakdown |
| `GET` | `/api/attempts/my-results` | Protected | Fetch student's submitted/timed-out quiz attempts |
| `GET` | `/api/attempts/:id` | Protected | View detailed evaluation & answer review after submission |

### Admin & Contact
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Admin | Platform summary statistics and recent attempts |
| `GET` | `/api/admin/students` | Admin | List registered students with activity stats |
| `GET` | `/api/admin/students/:id` | Admin | View student profile and attempt history |
| `GET` | `/api/admin/results` | Admin | Filterable list of all student quiz attempts |
| `POST` | `/api/contact` | Public | Submit a validated contact inquiry |

---

## Security Highlights
- **No Premature Answer Leakage**: `correctAnswer` and `explanation` are stripped from all student/public quiz endpoints (`GET /api/quizzes/:id`, `POST /api/attempts/start`) until after submission.
- **Server-Side Evaluation**: Scores, marks, pass/fail status, and elapsed duration are calculated strictly on the backend against stored quiz documents.
- **Duplicate Submission Guard**: Submitting an attempt twice returns `409 Conflict`.
- **No Hardcoded Admin Credentials**: Admin accounts are provisioned via `ADMIN_EMAIL` / `ADMIN_PASSWORD` environment variables using `npm run init-admin`.
- **Hardened Middleware**: `helmet`, strict `cors` allowlist via `CLIENT_URL`, `bcryptjs` (12 salt rounds), JWT verification, and rate limiting.

---

## Deployment Guide

### Database (MongoDB Atlas)
1. Create a free or dedicated cluster on MongoDB Atlas.
2. Create a database user and configure network access.
3. Copy the SRV connection string into `MONGO_URI`.

### Backend (Render)
1. Connect this repository to Render (or deploy via the included `render.yaml` Blueprint).
2. Set Root Directory to `backend`, Build Command to `npm install`, and Start Command to `npm start`.
3. Configure environment variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `CLIENT_URL=https://<your-vercel-domain>.vercel.app`
4. Run `npm run init-admin` (or `npm run seed`) once from the Render Shell to provision your initial admin account.

### Frontend (Vercel)
1. Import this repository in Vercel with Root Directory set to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Add environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. `frontend/vercel.json` is pre-configured to rewrite all SPA routes to `/index.html`.

---

## Screenshots
_Add production screenshots of the Landing Page, Student Dashboard, Timed Quiz Interface, Result Analysis, and Admin Console after deployment._

---

## Future Enhancements
- Randomized question/option ordering per attempt.
- CSV / PDF export for instructor gradebooks.
- Scheduled quiz availability windows (`opensAt` / `closesAt`).
- Multi-instructor team workspaces and question bank tags.

