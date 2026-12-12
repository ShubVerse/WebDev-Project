const ContactMessage = require('../models/ContactMessage');
const { AppError } = require('../middleware/errorHandler');
const { isValidEmail } = require('../utils/validation');

/**
 * POST /api/contact
 * Validates and persists contact inquiries.
 */
const submitContactForm = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || name.trim().length < 2) {
      throw new AppError('Please enter your full name (at least 2 characters).', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (!subject || subject.trim().length < 3) {
      throw new AppError('Please provide a subject (at least 3 characters).', 400);
    }
    if (!message || message.trim().length < 10) {
      throw new AppError('Message must be at least 10 characters long.', 400);
    }

    const inquiry = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out! Your message has been received.',
      inquiryId: inquiry._id,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { submitContactForm };
