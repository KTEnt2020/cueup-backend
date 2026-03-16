/**
 * Admin Routes
 * User management, analytics, reports
 */

const express = require('express');
const { User, Barber, Appointment, Payment, Review } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { Op } = require('sequelize');

const router = express.Router();

/**
 * GET /api/admin/stats
 * Get platform statistics
 */
router.get('/stats', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const totalUsers = await User.count();
    const totalBarbers = await Barber.count();
    const totalAppointments = await Appointment.count();
    const totalRevenue = await Payment.sum('amount', { where: { status: 'succeeded' } });
    const averageRating = await Review.findOne({
      attributes: [[require('sequelize').fn('AVG', require('sequelize').col('rating')), 'avgRating']],
      raw: true
    });

    res.json({
      status: 200,
      data: {
        totalUsers,
        totalBarbers,
        totalAppointments,
        totalRevenue,
        averageRating: averageRating.avgRating || 0
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/users
 * List all users
 */
router.get('/users', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, status } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (role) where.role = role;
    if (status) where.status = status;

    const users = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']]
    });

    res.json({
      status: 200,
      data: users.rows,
      pagination: {
        total: users.count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(users.count / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/admin/users/:userId/suspend
 * Suspend user account
 */
router.put('/users/:userId/suspend', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({ status: 404, message: 'User not found' });
    }

    await user.update({ status: 'suspended' });

    res.json({
      status: 200,
      message: 'User suspended',
      data: user
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/admin/users/:userId/activate
 * Activate user account
 */
router.put('/users/:userId/activate', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({ status: 404, message: 'User not found' });
    }

    await user.update({ status: 'active' });

    res.json({
      status: 200,
      message: 'User activated',
      data: user
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
