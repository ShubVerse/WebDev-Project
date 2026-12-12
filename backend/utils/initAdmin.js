const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

/**
 * Secure admin initialization script.
 * Reads ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME from environment variables
 * so no admin credentials are ever hardcoded in source code.
 */
const initAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Platform Administrator';

  if (!email || !password) {
    console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables must be set.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Error: ADMIN_PASSWORD must be at least 8 characters.');
    process.exit(1);
  }

  await connectDB();

  const normalizedEmail = email.trim().toLowerCase();
  let admin = await User.findOne({ email: normalizedEmail });

  if (admin) {
    admin.name = name.trim();
    admin.role = 'admin';
    admin.password = password;
    await admin.save();
    console.log(`Updated existing admin user: ${normalizedEmail}`);
  } else {
    admin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'admin',
      institution: 'QuizCraft Administration',
    });
    console.log(`Created new admin user: ${normalizedEmail}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

initAdmin().catch((err) => {
  console.error('Admin initialization failed:', err.message);
  process.exit(1);
});
