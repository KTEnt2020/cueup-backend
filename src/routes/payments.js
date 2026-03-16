/**
 * Payments Routes
 * Payment processing via Stripe
 */

const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || '');
const { Payment, Appointment, User, Barber } = require('../models');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/payments/create-intent
 * Create Stripe payment intent
 */
router.post('/create-intent', authenticate, async (req, res, next) => {
  try {
    const { appointmentId, amountInCents } = req.body;

    if (!appointmentId || !amountInCents) {
      return res.status(400).json({
        status: 400,
        message: 'Missing required fields'
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'usd',
      metadata: {
        appointmentId,
        customerId: req.user.id
      }
    });

    res.json({
      status: 200,
      clientSecret: paymentIntent.client_secret
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/payments/confirm
 * Confirm payment and create payment record
 */
router.post('/confirm', authenticate, async (req, res, next) => {
  try {
    const { appointmentId, stripePaymentIntentId } = req.body;

    const appointment = await Appointment.findByPk(appointmentId);
    if (!appointment || appointment.customerId !== req.user.id) {
      return res.status(400).json({
        status: 400,
        message: 'Invalid appointment'
      });
    }

    // Check with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(stripePaymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({
        status: 400,
        message: 'Payment not succeeded'
      });
    }

    // Create payment record
    const payment = await Payment.create({
      appointmentId,
      customerId: req.user.id,
      barberId: appointment.barberId,
      amount: appointment.totalPrice,
      stripePaymentIntentId,
      stripeChargeId: paymentIntent.charges.data[0]?.id,
      status: 'succeeded'
    });

    // Update appointment payment status
    await appointment.update({ paymentStatus: 'completed', status: 'confirmed' });

    res.json({
      status: 200,
      message: 'Payment confirmed',
      data: payment
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/payments
 * Get user payment history
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const payments = await Payment.findAll({
      where: { customerId: req.user.id },
      include: [
        { model: Appointment, as: 'appointment' },
        { model: Barber, as: 'barber', include: [{ model: User, as: 'user' }] }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      status: 200,
      data: payments
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
