import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { isNonEmptyString, isValidEmail, sanitizeText } from '../utils/validators.js';

const router = express.Router();

// POST /api/auth/signup
router.post(
  '/signup',
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body.name);
    const email = sanitizeText(req.body.email).toLowerCase();
    const password = String(req.body.password || '');
    const requestedRole = req.body.role === 'organizer' ? 'organizer' : 'user';
    const phone = sanitizeText(req.body.phone);
    const city = sanitizeText(req.body.city);
    const organizationName = sanitizeText(req.body.organizationName);

    if (!isNonEmptyString(name, 2)) {
      return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      passwordHash,
      role: requestedRole,
      phone,
      city,
      organizationName: requestedRole === 'organizer' ? organizationName : '',
    });

    const token = signAuthToken(user);
    res.status(201).json({
      message: 'Welcome to Evénto! Your account has been created.',
      token,
      user: user.toSafeObject(),
    });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const email = sanitizeText(req.body.email).toLowerCase();
    const password = String(req.body.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been suspended by an administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);
    res.json({
      message: 'Signed in successfully.',
      token,
      user: user.toSafeObject(),
    });
  })
);

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.json({ message: 'Signed out successfully.' });
});

// GET /api/auth/me
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toSafeObject ? req.user.toSafeObject() : req.user });
  })
);

// PUT /api/auth/profile
router.put(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body.name);
    if (!isNonEmptyString(name, 2)) {
      return res.status(400).json({ message: 'Name must be at least 2 characters.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.name = name;
    user.phone = sanitizeText(req.body.phone);
    user.city = sanitizeText(req.body.city);
    user.bio = sanitizeText(req.body.bio).slice(0, 400);
    if (user.role === 'organizer' || user.role === 'admin') {
      user.organizationName = sanitizeText(req.body.organizationName);
    }

    await user.save();
    res.json({
      message: 'Profile updated successfully.',
      user: user.toSafeObject(),
    });
  })
);

// PUT /api/auth/password
router.put(
  '/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || newPassword.length < 6) {
      return res.status(400).json({
        message: 'Current password and a new password of at least 6 characters are required.',
      });
    }

    const user = await User.findById(req.user._id);
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  })
);

export default router;
