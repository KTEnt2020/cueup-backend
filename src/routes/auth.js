/**
 * Authentication Routes
 * Sign up, sign in, password reset, token refresh
 */

const express = require('express');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { validateSignUp, validateSignIn } = require('../middleware/validation');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

/**
 * POST /api/auth/sign-up
 * Register new user
 */
router.post('/sign-up', validateSignUp, async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, phone, role } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({
        status: 409,
        message: 'Email already registered'
      });
    }

    // Create new user
    const user = await User.create({
      email,
      password,
      firstName,
      lastName,
      phone,
      role: role === 'barber' ? 'barber' : 'customer'
    });

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(201).json({
      status: 201,
      message: 'User created successfully',
      user: user.getPublicProfile(),
      token
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/sign-in
 * Authenticate user
 */
router.post('/sign-in', validateSignIn, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({
        status: 401,
        message: 'Invalid email or password'
      });
    }

    if (!user.comparePassword(password)) {
      return res.status(401).json({
        status: 401,
        message: 'Invalid email or password'
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        status: 403,
        message: 'Account suspended'
      });
    }

    // Update last login
    await user.update({ lastLoginAt: new Date() });

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      status: 200,
      message: 'Sign in successful',
      user: user.getPublicProfile(),
      token
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/refresh-token
 * Generate new JWT token
 */
router.post('/refresh-token', authenticate, async (req, res) => {
  const token = jwt.sign(
    { id: req.user.id, email: req.user.email, role: req.user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  res.json({
    status: 200,
    token
  });
});

/**
 * GET /api/auth/me
 * Get current user profile
 */
router.get('/me', authenticate, async (req, res) => {
  res.json({
    status: 200,
    user: req.user.getPublicProfile()
  });
});

/**
 * POST /api/auth/logout
 * Logout user (client-side token deletion)
 */
router.post('/logout', authenticate, (req, res) => {
  res.json({
    status: 200,
    message: 'Logged out successfully'
  });
});

module.exports = router;
