import User from '../models/User.js';
import CareerProfile from '../models/CareerProfile.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';
import { upsertCareerDnaForUser } from './profile.controller.js';

const generateToken = (id) => {
  return jwt.sign({ id }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const userExists = await User.findOne({ email });
  if (userExists) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  return res.status(201).json({
    token: generateToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      isOnboarded: user.isOnboarded,
      profileCompleteness: user.profileCompleteness,
    },
  });
});

export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  user.lastActiveAt = new Date();
  await user.save();

  return res.json({
    token: generateToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      isOnboarded: user.isOnboarded,
      profileCompleteness: user.profileCompleteness,
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  const profile = await CareerProfile.findOne({ user: req.user.id });
  return res.json({
    user,
    profile,
  });
});

// Backward-compatible profile save endpoint routed through Career DNA engine
export const saveProfile = asyncHandler(async (req, res) => {
  const profile = await upsertCareerDnaForUser(req.user.id, req.body);
  return res.json({
    message: 'Profile saved successfully',
    profile,
    completeness: profile.dnaCompleteness,
  });
});
