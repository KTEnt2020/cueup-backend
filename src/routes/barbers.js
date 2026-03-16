/**
 * Barbers Routes
 * Search, filter, get profiles, manage services
 */

const express = require('express');
const { Op } = require('sequelize');
const { Barber, User, Service, Review, Appointment } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBarberProfile, validateService, validatePagination } = require('../middleware/validation');

const router = express.Router();

/**
 * GET /api/barbers
 * Search and filter barbers (public) - with seeding
 */
router.get('/', validatePagination, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, specialty, minRating, maxDistance, latitude, longitude } = req.query;
    const offset = (page - 1) * limit;

    // Seed barbers if none exist
    const existingBarbers = await Barber.count();
    if (existingBarbers === 0) {
      await seedBarbers();
    }

    let where = {};

    // Search by name or bio
    if (search) {
      where = {
        ...where,
        [Op.or]: [
          { '$user.firstName$': { [Op.iLike]: `%${search}%` } },
          { '$user.lastName$': { [Op.iLike]: `%${search}%` } },
          { bio: { [Op.iLike]: `%${search}%` } }
        ]
      };
    }

    // Filter by specialty
    if (specialty) {
      where.specialty = { [Op.contains]: [specialty] };
    }

    // Filter by rating
    if (minRating) {
      where.averageRating = { [Op.gte]: minRating };
    }

    const barbers = await Barber.findAndCountAll({
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'profileImage', 'email', 'phone'] },
        { model: Service, as: 'services', attributes: ['id', 'name', 'price', 'duration'] }
      ],
      limit: parseInt(limit),
      offset,
      order: [['averageRating', 'DESC']]
    });

    res.json({
      status: 200,
      data: barbers.rows,
      pagination: {
        total: barbers.count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(barbers.count / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/barbers/:barberId
 * Get barber profile with services and reviews
 */
router.get('/:barberId', async (req, res, next) => {
  try {
    const { barberId } = req.params;

    const barber = await Barber.findByPk(barberId, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'profileImage', 'email', 'phone', 'createdAt'] },
        { model: Service, as: 'services' },
        {
          model: Review,
          as: 'reviews',
          include: [{ model: User, as: 'customer', attributes: ['firstName', 'lastName', 'profileImage'] }],
          limit: 5,
          order: [['createdAt', 'DESC']]
        }
      ]
    });

    if (!barber) {
      return res.status(404).json({
        status: 404,
        message: 'Barber not found'
      });
    }

    res.json({
      status: 200,
      data: barber
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/barbers/:barberId/status
 * Update barber status (available/unavailable/on_break)
 */
router.patch('/:barberId/status', authenticate, authorize('barber', 'admin'), async (req, res, next) => {
  try {
    const { barberId } = req.params;
    const { status, statusMessage } = req.body;

    if (!['available', 'unavailable', 'on_break'].includes(status)) {
      return res.status(400).json({
        status: 400,
        message: 'Invalid status. Must be: available, unavailable, or on_break'
      });
    }

    const barber = await Barber.findByPk(barberId);

    if (!barber) {
      return res.status(404).json({ status: 404, message: 'Barber not found' });
    }

    // Check ownership
    if (barber.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ status: 403, message: 'Forbidden' });
    }

    await barber.update({
      status,
      statusMessage: statusMessage || null,
      statusUpdatedAt: new Date()
    });

    res.json({
      status: 200,
      message: 'Status updated',
      data: barber
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/barbers
 * Create barber profile
 */
router.post('/', authenticate, authorize('barber', 'admin'), validateBarberProfile, async (req, res, next) => {
  try {
    const { bio, yearsExperience, hourlyRate, location, specialty, businessName, taxId } = req.body;

    // Check if barber profile already exists
    const existingBarber = await Barber.findOne({ where: { userId: req.user.id } });
    if (existingBarber) {
      return res.status(409).json({
        status: 409,
        message: 'Barber profile already exists'
      });
    }

    const barber = await Barber.create({
      userId: req.user.id,
      bio,
      yearsExperience,
      hourlyRate,
      location,
      specialty: specialty || [],
      businessName,
      taxId
    });

    res.status(201).json({
      status: 201,
      message: 'Barber profile created',
      data: barber
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/barbers/:barberId
 * Update barber profile
 */
router.put('/:barberId', authenticate, authorize('barber', 'admin'), validateBarberProfile, async (req, res, next) => {
  try {
    const { barberId } = req.params;
    const barber = await Barber.findByPk(barberId);

    if (!barber) {
      return res.status(404).json({ status: 404, message: 'Barber not found' });
    }

    // Check ownership
    if (barber.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ status: 403, message: 'Forbidden' });
    }

    await barber.update(req.body);

    res.json({
      status: 200,
      message: 'Barber profile updated',
      data: barber
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/barbers/:barberId/services
 * Create service
 */
router.post('/:barberId/services', authenticate, authorize('barber', 'admin'), validateService, async (req, res, next) => {
  try {
    const { barberId } = req.params;
    const barber = await Barber.findByPk(barberId);

    if (!barber) {
      return res.status(404).json({ status: 404, message: 'Barber not found' });
    }

    if (barber.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ status: 403, message: 'Forbidden' });
    }

    const service = await Service.create({
      barberId,
      ...req.body
    });

    res.status(201).json({
      status: 201,
      message: 'Service created',
      data: service
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/barbers/:barberId/availability
 * Get available time slots for a barber (next 7 days)
 */
router.get('/:barberId/availability', async (req, res, next) => {
  try {
    const { barberId } = req.params;
    const barber = await Barber.findByPk(barberId);

    if (!barber) {
      return res.status(404).json({ status: 404, message: 'Barber not found' });
    }

    // Generate mock availability for next 7 days
    const slots = generateAvailabilitySlots(7);

    res.json({
      status: 200,
      data: slots
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Helper: Generate availability slots (9AM-5PM, every 30 min, Mon-Sat, skip lunch 12-1PM)
 */
function generateAvailabilitySlots(days) {
  const slots = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < days; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const dayOfWeek = date.getDay();

    // Skip Sundays
    if (dayOfWeek === 0) continue;

    const dateStr = date.toISOString().split('T')[0];

    // Generate slots 9AM-5PM, every 30 min, skip 12-1PM
    for (let hour = 9; hour < 17; hour++) {
      for (let min = 0; min < 60; min += 30) {
        // Skip lunch hour
        if (hour === 12) continue;

        const time = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        slots.push({
          date: dateStr,
          time,
          available: true
        });
      }
    }
  }

  return slots;
}

/**
 * Helper: Seed 5 fake barbers
 */
async function seedBarbers() {
  try {
    // Create 5 fake users with barber role
    const fakeBarbers = [
      {
        firstName: 'Marcus',
        lastName: 'Johnson',
        email: `marcus.johnson+${Date.now()}@barbers.local`,
        password: 'BarbersPass123!',
        phone: '+14155551234',
        role: 'barber'
      },
      {
        firstName: 'DeShawn',
        lastName: 'Williams',
        email: `deshawn.williams+${Date.now()}@barbers.local`,
        password: 'BarbersPass123!',
        phone: '+14155552345',
        role: 'barber'
      },
      {
        firstName: 'Carlos',
        lastName: 'Rivera',
        email: `carlos.rivera+${Date.now()}@barbers.local`,
        password: 'BarbersPass123!',
        phone: '+14155553456',
        role: 'barber'
      },
      {
        firstName: 'Andre',
        lastName: 'Thompson',
        email: `andre.thompson+${Date.now()}@barbers.local`,
        password: 'BarbersPass123!',
        phone: '+14155554567',
        role: 'barber'
      },
      {
        firstName: 'James',
        lastName: 'Brown',
        email: `james.brown+${Date.now()}@barbers.local`,
        password: 'BarbersPass123!',
        phone: '+14155555678',
        role: 'barber'
      }
    ];

    const specialties = ['Fades & Tapers', 'Beard Grooming', 'Hair Coloring', 'Loc Maintenance', 'Classic Cuts'];
    const prices = [35, 40, 55, 45, 30];
    const ratings = [4.9, 4.8, 4.7, 4.9, 4.6];
    const emojis = ['💈', '✂️', '🎨', '🔥', '⭐'];

    for (let i = 0; i < fakeBarbers.length; i++) {
      // Create user
      const user = await User.create(fakeBarbers[i]);

      // Create barber profile
      const barber = await Barber.create({
        userId: user.id,
        specialty: [specialties[i]],
        hourlyRate: prices[i],
        averageRating: ratings[i],
        bio: `${specialties[i]} specialist with 8+ years experience. Expert in delivering quality cuts and styles.`,
        location: {
          address: `${100 + i * 100} Barber Ave`,
          city: 'Dallas',
          state: 'TX',
          zip: '75001',
          latitude: 32.7767 + Math.random() * 0.05,
          longitude: -96.7970 + Math.random() * 0.05
        },
        isVerified: true,
        totalReviews: Math.floor(Math.random() * 50) + 10,
        totalAppointments: Math.floor(Math.random() * 200) + 50
      });

      // Create services for this barber
      const services = [
        { name: 'Classic Haircut', price: prices[i], duration: 30, category: 'haircut' },
        { name: 'Fade + Line Up', price: prices[i] + 10, duration: 40, category: 'haircut' },
        { name: 'Beard Trim', price: Math.round(prices[i] * 0.6), duration: 20, category: 'beard' },
        { name: 'Full Shave', price: prices[i], duration: 35, category: 'shave' }
      ];

      for (const svc of services) {
        await Service.create({
          barberId: barber.id,
          ...svc
        });
      }
    }

    console.log('✓ Seeded 5 barbers with services');
  } catch (error) {
    console.error('Error seeding barbers:', error.message);
  }
}

module.exports = router;
