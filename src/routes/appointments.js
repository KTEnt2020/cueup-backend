/**
 * Appointments Routes
 * Booking, cancellation, status updates
 */

const express = require('express');
const { Appointment, Service, Payment, User, Barber } = require('../models');
const { authenticate } = require('../middleware/auth');
const { validateAppointment, validateAppointmentUpdate, validatePagination } = require('../middleware/validation');

const router = express.Router();

/**
 * GET /api/appointments/my
 * Get user's upcoming appointments (shorthand)
 */
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const appointments = await Appointment.findAll({
      where: {
        customerId: req.user.id,
        status: 'confirmed'
      },
      include: [
        { model: User, as: 'customer', attributes: ['id', 'firstName', 'lastName', 'profileImage'] },
        { model: Barber, as: 'barber', include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'profileImage'] }] }
      ],
      order: [['scheduledAt', 'ASC']]
    });

    // Fetch services for each appointment
    const enrichedAppointments = await Promise.all(
      appointments.map(async (apt) => {
        const services = await Service.findAll({
          where: { id: apt.serviceIds }
        });
        return {
          ...apt.toJSON(),
          services
        };
      })
    );

    res.json({
      status: 200,
      data: enrichedAppointments
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/appointments
 * List user's appointments
 */
router.get('/', authenticate, validatePagination, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const offset = (page - 1) * limit;

    const where = { customerId: req.user.id };
    if (status) where.status = status;

    const appointments = await Appointment.findAndCountAll({
      where,
      include: [
        { model: User, as: 'customer' },
        { model: Barber, as: 'barber', include: [{ model: User, as: 'user' }] }
      ],
      limit: parseInt(limit),
      offset,
      order: [['scheduledAt', 'DESC']]
    });

    res.json({
      status: 200,
      data: appointments.rows,
      pagination: {
        total: appointments.count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(appointments.count / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/appointments
 * Create appointment
 */
router.post('/', authenticate, validateAppointment, async (req, res, next) => {
  try {
    const { barberId, serviceIds, scheduledAt, dateTime, notes } = req.body;
    const scheduledDateTime = scheduledAt || dateTime;

    if (!scheduledDateTime) {
      return res.status(400).json({
        status: 400,
        message: 'scheduledAt or dateTime is required'
      });
    }

    if (!serviceIds || serviceIds.length === 0) {
      return res.status(400).json({
        status: 400,
        message: 'At least one service is required'
      });
    }

    // Get barber to find their ID
    const barber = await Barber.findByPk(barberId);
    if (!barber) {
      return res.status(404).json({
        status: 404,
        message: 'Barber not found'
      });
    }

    // Validate services
    const services = await Service.findAll({
      where: { id: serviceIds, barberId }
    });

    if (services.length !== serviceIds.length) {
      return res.status(400).json({
        status: 400,
        message: 'Invalid service IDs'
      });
    }

    // Calculate total price and duration
    const totalPrice = services.reduce((sum, s) => sum + parseFloat(s.price), 0);
    const duration = services.reduce((sum, s) => sum + s.duration, 0);

    const appointment = await Appointment.create({
      customerId: req.user.id,
      barberId,
      serviceIds,
      scheduledAt: new Date(scheduledDateTime),
      duration,
      totalPrice,
      status: 'confirmed',
      paymentStatus: 'pending',
      notes
    });

    // Fetch created appointment with relations
    const fullAppointment = await Appointment.findByPk(appointment.id, {
      include: [
        { model: User, as: 'customer', attributes: ['id', 'firstName', 'lastName', 'profileImage'] },
        { model: Barber, as: 'barber', include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'profileImage'] }] }
      ]
    });

    res.status(201).json({
      status: 201,
      message: 'Appointment confirmed',
      data: {
        ...fullAppointment.toJSON(),
        services
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/appointments/:appointmentId
 * Update appointment status
 */
router.put('/:appointmentId', authenticate, validateAppointmentUpdate, async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    const appointment = await Appointment.findByPk(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        status: 404,
        message: 'Appointment not found'
      });
    }

    // Check ownership
    if (appointment.customerId !== req.user.id && appointment.barberId !== req.user.id) {
      return res.status(403).json({ status: 403, message: 'Forbidden' });
    }

    await appointment.update(req.body);

    res.json({
      status: 200,
      message: 'Appointment updated',
      data: appointment
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/appointments/:appointmentId
 * Cancel appointment
 */
router.delete('/:appointmentId', authenticate, async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    const appointment = await Appointment.findByPk(appointmentId);

    if (!appointment) {
      return res.status(404).json({ status: 404, message: 'Appointment not found' });
    }

    if (appointment.customerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ status: 403, message: 'Forbidden' });
    }

    await appointment.update({
      status: 'cancelled',
      cancelledAt: new Date(),
      cancelledBy: 'customer'
    });

    res.json({
      status: 200,
      message: 'Appointment cancelled'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
