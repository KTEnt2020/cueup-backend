/**
 * Reviews Routes
 * Create, get, update reviews
 */

const express = require('express');
const { Review, Appointment, User } = require('../models');
const { authenticate } = require('../middleware/auth');
const { validateReview } = require('../middleware/validation');

const router = express.Router();

/**
 * GET /api/reviews/:barberId
 * Get barber reviews
 */
router.get('/:barberId', async (req, res, next) => {
  try {
    const { barberId } = req.params;

    const reviews = await Review.findAll({
      where: { barberId },
      include: [{ model: User, as: 'customer', attributes: ['id', 'firstName', 'lastName', 'profileImage'] }],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      status: 200,
      data: reviews
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/reviews
 * Create review
 */
router.post('/', authenticate, validateReview, async (req, res, next) => {
  try {
    const { appointmentId, barberId, rating, comment, cleanliness, communication, valueForMoney, ambiance } = req.body;

    // Validate appointment
    const appointment = await Appointment.findByPk(appointmentId);
    if (!appointment || appointment.customerId !== req.user.id) {
      return res.status(400).json({
        status: 400,
        message: 'Invalid appointment'
      });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({ where: { appointmentId } });
    if (existingReview) {
      return res.status(409).json({
        status: 409,
        message: 'Review already exists for this appointment'
      });
    }

    const review = await Review.create({
      appointmentId,
      customerId: req.user.id,
      barberId,
      rating,
      comment,
      cleanliness,
      communication,
      valueForMoney,
      ambiance
    });

    res.status(201).json({
      status: 201,
      message: 'Review created',
      data: review
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
