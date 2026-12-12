const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Quiz = require('../models/Quiz');

const sampleQuizzes = [
  {
    title: 'Modern JavaScript & ES6+ Mastery',
    description:
      'Evaluate your command of closures, promises, async/await, event loop mechanics, and modern ES6+ syntax.',
    category: 'JavaScript',
    duration: 10,
    difficulty: 'Medium',
    passingPercentage: 60,
    isPublished: true,
    questions: [
      {
        questionText: 'Which microtask queue runs immediately after the current synchronous call stack clears?',
        options: [
          'setTimeout callbacks',
          'Promise .then() callbacks',
          'setInterval callbacks',
          'DOM click event handlers',
        ],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'Promise reactions (.then, .catch, .finally) are scheduled in the microtask queue, which drains before the next macrotask such as setTimeout.',
      },
      {
        questionText: 'What is the output of `typeof null` in JavaScript?',
        options: ['"null"', '"undefined"', '"object"', '"boolean"'],
        correctAnswer: 2,
        marks: 2,
        explanation:
          'Due to a historical quirk from the first implementation of JavaScript, typeof null evaluates to "object".',
      },
      {
        questionText: 'Which array method returns a new array without mutating the original array?',
        options: ['Array.prototype.splice()', 'Array.prototype.sort()', 'Array.prototype.map()', 'Array.prototype.reverse()'],
        correctAnswer: 2,
        marks: 2,
        explanation:
          'map() creates and returns a new array populated with the results of calling a function on every element, whereas splice, sort, and reverse mutate in place.',
      },
      {
        questionText: 'What does the nullish coalescing operator (??) check before falling back to the right-hand operand?',
        options: [
          'Any falsy value including 0 and ""',
          'Only null and undefined',
          'Only NaN and false',
          'Only empty strings',
        ],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'The ?? operator only falls back when the left-hand side is null or undefined, preserving 0, false, and "".',
      },
      {
        questionText: 'Which statement accurately describes a JavaScript closure?',
        options: [
          'A class that cannot be subclassed',
          'A function bundled together with references to its lexical environment',
          'A synchronous loop that blocks the main thread',
          'A method used exclusively to close WebSocket connections',
        ],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'A closure gives an inner function access to its outer function scope even after the outer function has returned.',
      },
    ],
  },
  {
    title: 'React Architecture & Hooks Fundamentals',
    description:
      'Test your practical knowledge of React component lifecycles, hooks, state updates, memoization, and routing.',
    category: 'React & Frontend',
    duration: 12,
    difficulty: 'Easy',
    passingPercentage: 60,
    isPublished: true,
    questions: [
      {
        questionText: 'Why should you pass a stable, unique `key` prop when rendering lists in React?',
        options: [
          'To encrypt list items in the DOM',
          'To help React identify which items changed, were added, or were removed during reconciliation',
          'To automatically sort the list alphabetically',
          'To avoid importing React in JSX files',
        ],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'Stable keys let React match elements across renders efficiently without recreating DOM nodes unnecessarily.',
      },
      {
        questionText: 'When updating state based on the previous state value, which form is safest?',
        options: [
          'setCount(count + 1)',
          'setCount(prev => prev + 1)',
          'state.count = state.count + 1',
          'useEffect(() => count++)',
        ],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'Functional updater callbacks (prev => prev + 1) always receive the latest queued state even across batched updates.',
      },
      {
        questionText: 'What is the purpose of returning a cleanup function from `useEffect`?',
        options: [
          'To force a full browser reload',
          'To unsubscribe listeners, cancel timers, or abort requests before re-running or unmounting',
          'To reset all context providers to null',
          'To compile CSS modules at runtime',
        ],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'Cleanup functions prevent memory leaks and stale subscriptions when dependencies change or the component unmounts.',
      },
      {
        questionText: 'Which hook lets you store a mutable value that persists across renders without triggering a re-render?',
        options: ['useState', 'useReducer', 'useRef', 'useContext'],
        correctAnswer: 2,
        marks: 2,
        explanation:
          'Mutating ref.current does not schedule a re-render, making useRef ideal for DOM refs, timer IDs, and mutable flags.',
      },
      {
        questionText: 'In React Router, what does a nested `<Outlet />` render?',
        options: [
          'A 404 fallback page only',
          'The matched child route component inside a parent layout',
          'External hyperlinks in a new tab',
          'Server-side Express middleware',
        ],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'Outlet acts as a placeholder in a parent layout route where matched child routes render.',
      },
    ],
  },
  {
    title: 'Node.js, Express & REST Security',
    description:
      'Assess your understanding of Express middleware, JWT authentication, bcrypt hashing, HTTP status codes, and API security.',
    category: 'Backend & APIs',
    duration: 15,
    difficulty: 'Hard',
    passingPercentage: 70,
    isPublished: true,
    questions: [
      {
        questionText: 'Which HTTP status code is most appropriate when a user attempts to submit an already-submitted quiz?',
        options: ['200 OK', '201 Created', '409 Conflict', '502 Bad Gateway'],
        correctAnswer: 2,
        marks: 3,
        explanation:
          '409 Conflict signals that the request cannot be completed because it conflicts with the current state of the target resource.',
      },
      {
        questionText: 'Why should quiz score calculation always happen on the backend rather than the frontend?',
        options: [
          'Browsers cannot perform floating-point arithmetic',
          'Frontend code and network payloads can be inspected or tampered with by the client',
          'Express is faster at rendering HTML than React',
          'MongoDB rejects documents saved by React',
        ],
        correctAnswer: 1,
        marks: 3,
        explanation:
          'Anything sent to the client can be inspected in DevTools or modified. Server-side evaluation protects answer keys and score integrity.',
      },
      {
        questionText: 'Why is bcrypt preferred over fast cryptographic hashes like SHA-256 for password storage?',
        options: [
          'bcrypt is reversible so admins can recover forgotten passwords',
          'bcrypt incorporates a salt and a configurable work factor to resist brute-force and rainbow table attacks',
          'bcrypt compresses passwords into 4-byte integers',
          'SHA-256 is not supported in Node.js',
        ],
        correctAnswer: 1,
        marks: 3,
        explanation:
          'Adaptive key-derivation functions like bcrypt are intentionally computationally expensive and salted per password.',
      },
      {
        questionText: 'In Express error-handling middleware, how many parameters must the function signature declare?',
        options: ['2 (req, res)', '3 (req, res, next)', '4 (err, req, res, next)', '1 (err)'],
        correctAnswer: 2,
        marks: 3,
        explanation:
          'Express identifies error-handling middleware specifically by its 4-argument signature: (err, req, res, next).',
      },
      {
        questionText: 'What does setting `select: false` on a Mongoose schema field such as `password` accomplish?',
        options: [
          'Prevents the password from ever being saved to MongoDB',
          'Excludes the field from query results by default unless explicitly requested with .select("+password")',
          'Makes the field read-only in the browser',
          'Automatically encrypts the database disk volume',
        ],
        correctAnswer: 1,
        marks: 3,
        explanation:
          'select: false prevents accidental password hash exposure across normal queries while still allowing explicit retrieval during login.',
      },
    ],
  },
  {
    title: 'MongoDB & Data Structures Essentials',
    description:
      'Challenge yourself on MongoDB indexing, schema design, Big-O complexity, and core algorithmic data structures.',
    category: 'Databases & CS',
    duration: 12,
    difficulty: 'Medium',
    passingPercentage: 60,
    isPublished: true,
    questions: [
      {
        questionText: 'What is the average-case time complexity of looking up a key in a hash table / JavaScript Map?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctAnswer: 0,
        marks: 2,
        explanation:
          'Hash-based lookups resolve directly to a bucket in O(1) expected constant time.',
      },
      {
        questionText: 'What is the primary trade-off of adding multiple indexes to a MongoDB collection?',
        options: [
          'Queries become slower while writes become faster',
          'Read queries become faster, while write operations and storage overhead increase slightly',
          'Documents lose their _id field',
          'Mongoose stops validating schemas',
        ],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'Indexes accelerate query filtering and sorting, at the cost of updating index B-trees on inserts/updates and extra RAM/disk usage.',
      },
      {
        questionText: 'Which data structure follows Last-In, First-Out (LIFO) ordering?',
        options: ['Queue', 'Stack', 'Min-Heap', 'Adjacency List'],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'A stack pushes and pops elements from the top, resulting in Last-In, First-Out order.',
      },
      {
        questionText: 'In Mongoose, which method replaces referenced ObjectIds with the actual documents from another collection?',
        options: ['.aggregate()', '.populate()', '.lean()', '.distinct()'],
        correctAnswer: 1,
        marks: 2,
        explanation:
          'populate() resolves ObjectId references (ref) into full subdocuments in query results.',
      },
      {
        questionText: 'When should you embed subdocuments (like quiz questions inside a Quiz) vs. referencing a separate collection?',
        options: [
          'Embed when child items are tightly coupled, bounded in size, and almost always read together with the parent',
          'Always embed every user and every log entry into one document',
          'Never embed arrays in MongoDB',
          'Only embed when documents exceed 16 MB',
        ],
        correctAnswer: 0,
        marks: 2,
        explanation:
          'Embedding bounded, tightly coupled data minimizes joins/round-trips, while unbounded relationships like QuizAttempts belong in their own collection.',
      },
    ],
  },
];

const seedDatabase = async () => {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || 'Platform Administrator';

  if (!adminEmail || !adminPassword) {
    console.error(
      'Error: Please set ADMIN_EMAIL and ADMIN_PASSWORD in your environment before running seed.'
    );
    process.exit(1);
  }

  await connectDB();

  const normalizedAdminEmail = adminEmail.trim().toLowerCase();
  let admin = await User.findOne({ email: normalizedAdminEmail });
  if (!admin) {
    admin = await User.create({
      name: adminName.trim(),
      email: normalizedAdminEmail,
      password: adminPassword,
      role: 'admin',
      institution: 'QuizCraft Administration',
    });
    console.log(`Created admin account: ${normalizedAdminEmail}`);
  } else {
    console.log(`Using existing admin account: ${normalizedAdminEmail}`);
  }

  let createdCount = 0;
  for (const quizData of sampleQuizzes) {
    const exists = await Quiz.findOne({ title: quizData.title });
    if (!exists) {
      await Quiz.create({
        ...quizData,
        createdBy: admin._id,
      });
      createdCount += 1;
    }
  }

  console.log(`Seed complete. Created ${createdCount} new sample quiz(zes).`);
  await mongoose.disconnect();
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Database seeding failed:', err.message);
  process.exit(1);
});
