const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  profileImage: user.profileImage,
  bio: user.bio,
  preferredLanguages: user.preferredLanguages,
  skills: user.skills,
  role: user.role,
  status: user.status || 'active',
  rating: user.rating,
  highestRating: user.highestRating ?? user.rating,
  previousRating: user.previousRating ?? user.rating,
  lastRatingDelta: user.lastRatingDelta ?? 0,
  ratedBattlesCount: user.ratedBattlesCount ?? 0,
  totalBattles: user.totalBattles,
  wins: user.wins,
  losses: user.losses,
  draws: user.draws,
  createdAt: user.createdAt,
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { username, email, password, preferredLanguages } = req.body;

  if (!username || !email || !password) {
    throw new ApiError(400, 'Username, email, and password are required');
  }

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long');
  }

  const existing = await User.findOne({
    $or: [{ email: email.toLowerCase().trim() }, { username: username.trim() }],
  });

  if (existing) {
    if (existing.email === email.toLowerCase().trim()) {
      throw new ApiError(409, 'Email is already registered');
    }
    throw new ApiError(409, 'Username is already taken');
  }

  const validLangs = ['javascript', 'python', 'cpp', 'java'];
  const langs = Array.isArray(preferredLanguages)
    ? preferredLanguages.filter((l) => validLangs.includes(l))
    : ['javascript'];

  const user = await User.create({
    username: username.trim(),
    email: email.toLowerCase().trim(),
    password,
    preferredLanguages: langs.length > 0 ? langs : ['javascript'],
  });

  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact support.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user._id);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Get current authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

// @desc    Request password reset token (interface ready for email integration)
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, 'Email address is required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (user) {
    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
  }

  // Always return generic success message to prevent email enumeration
  res.status(200).json({
    success: true,
    message: 'If an account with that email exists, password reset instructions have been prepared.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  sanitizeUser,
};
