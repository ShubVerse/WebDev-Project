const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const { isValidEmail } = require('../utils/validation');

const signToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ id: user._id, role: user.role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const formatUserResponse = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  bio: user.bio || '',
  institution: user.institution || '',
  createdAt: user.createdAt,
});

/**
 * POST /api/auth/register
 * Registers a new student account. Never accepts elevated role from public signup.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword, institution } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw new AppError('Full name must be at least 2 characters.', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw new AppError('Passwords do not match.', 400);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'student',
      institution: typeof institution === 'string' ? institution.trim() : '',
    });

    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 * Authenticates student or admin user and issues a signed JWT.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!isValidEmail(email) || !password) {
      throw new AppError('Please enter both a valid email and password.', 400);
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken(user);

    res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
const getMe = async (req, res) => {
  res.json({
    success: true,
    user: formatUserResponse(req.user),
  });
};

/**
 * PUT /api/auth/me
 * Updates profile fields (and optionally password) for the authenticated user.
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, bio, institution, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      throw new AppError('User not found.', 404);
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        throw new AppError('Name must be at least 2 characters.', 400);
      }
      user.name = name.trim();
    }

    if (bio !== undefined) {
      user.bio = String(bio).trim().slice(0, 240);
    }

    if (institution !== undefined) {
      user.institution = String(institution).trim().slice(0, 120);
    }

    if (newPassword) {
      if (!currentPassword) {
        throw new AppError('Current password is required to set a new password.', 400);
      }
      const isValidCurrent = await user.comparePassword(currentPassword);
      if (!isValidCurrent) {
        throw new AppError('Current password is incorrect.', 400);
      }
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        throw new AppError('New password must be at least 6 characters.', 400);
      }
      user.password = newPassword;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: formatUserResponse(user),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, updateProfile };
