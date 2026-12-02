const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middleware/auth');

const register = asyncHandler(async (req, res) => {
  const { name, email, password, jobTitle } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required');
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    jobTitle: jobTitle ? String(jobTitle).trim() : 'Software Engineer',
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: user.toJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(String(password));
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user._id);

  res.json({
    success: true,
    token,
    user: user.toJSON(),
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, jobTitle, bio, avatarColor, currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (trimmed.length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters');
    }
    user.name = trimmed;
  }

  if (jobTitle !== undefined) {
    user.jobTitle = String(jobTitle).trim();
  }

  if (bio !== undefined) {
    user.bio = String(bio).trim();
  }

  if (avatarColor !== undefined && /^#[0-9a-fA-F]{6}$/.test(String(avatarColor))) {
    user.avatarColor = String(avatarColor);
  }

  if (newPassword) {
    if (!currentPassword) {
      throw new ApiError(400, 'Current password is required to set a new password');
    }
    const isMatch = await user.comparePassword(String(currentPassword));
    if (!isMatch) {
      throw new ApiError(401, 'Current password is incorrect');
    }
    if (String(newPassword).length < 6) {
      throw new ApiError(400, 'New password must be at least 6 characters');
    }
    user.passwordHash = await User.hashPassword(String(newPassword));
  }

  await user.save();

  res.json({
    success: true,
    user: user.toJSON(),
  });
});

const searchUsers = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const filter = q
    ? {
        $or: [
          { name: { $regex: q, $options: 'i' } },
          { email: { $regex: q, $options: 'i' } },
        ],
      }
    : {};

  const users = await User.find(filter)
    .select('name email jobTitle avatarColor')
    .limit(20)
    .sort({ name: 1 });

  res.json({
    success: true,
    users,
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  searchUsers,
};
