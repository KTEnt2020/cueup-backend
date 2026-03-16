/**
 * API Routes Index
 * Main router combining all sub-routes
 */

const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const barbersRoutes = require('./barbers');
const appointmentsRoutes = require('./appointments');
const servicesRoutes = require('./services');
const reviewsRoutes = require('./reviews');
const paymentsRoutes = require('./payments');
const messagesRoutes = require('./messages');
const adminRoutes = require('./admin');

// ===== Public Routes =====
router.use('/auth', authRoutes);

// ===== Protected Routes =====
router.use('/barbers', barbersRoutes);
router.use('/appointments', appointmentsRoutes);
router.use('/services', servicesRoutes);
router.use('/reviews', reviewsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/messages', messagesRoutes);

// ===== Admin Routes =====
router.use('/admin', adminRoutes);

module.exports = router;
