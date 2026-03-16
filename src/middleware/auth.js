/**
 * Authentication Middleware
 * JWT token verification and role-based access control
 */

const jwt = require('jsonwebtoken');
const { User } = require('../models');

/**
 * Verify JWT token and attach user to request
 */
const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        status: 401,
        message: 'Missing authentication token'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);

    if (!user || user.status === 'suspended') {
      return res.status(401).json({
        status: 401,
        message: 'User not found or suspended'
      });
    }

    req.user = user;
    req.userId = user.id;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 401,
        message: 'Token expired',
        code: 'TOKEN_EXPIRED'
      });
    }
    res.status(401).json({
      status: 401,
      message: 'Invalid token'
    });
  }
};

/**
 * Check if user has required role
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 401,
        message: 'Unauthorized'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 403,
        message: 'Forbidden - insufficient permissions'
      });
    }

    next();
  };
};

/**
 * Check if user is admin
 */
const isAdmin = (req, res, next) => {
  authorize('admin')(req, res, next);
};

/**
 * Check if user is barber
 */
const isBarber = (req, res, next) => {
  authorize('barber', 'admin')(req, res, next);
};

/**
 * Check if user owns resource
 */
const isOwner = (resourceUserId) => {
  return (req, res, next) => {
    if (req.user.id !== resourceUserId && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 403,
        message: 'Forbidden - you do not own this resource'
      });
    }
    next();
  };
};

module.exports = {
  authenticate,
  authorize,
  isAdmin,
  isBarber,
  isOwner
};
