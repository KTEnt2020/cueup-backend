/**
 * Services Routes
 * List services with prices and details
 */

const express = require('express');
const { Service } = require('../models');

const router = express.Router();

/**
 * GET /api/services
 * Get all services
 */
router.get('/', async (req, res, next) => {
  try {
    const services = await Service.findAll({
      where: { isActive: true },
      order: [['category', 'ASC'], ['price', 'ASC']]
    });

    res.json({
      status: 200,
      data: services
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/services/:serviceId
 * Get service details
 */
router.get('/:serviceId', async (req, res, next) => {
  try {
    const { serviceId } = req.params;
    const service = await Service.findByPk(serviceId);

    if (!service) {
      return res.status(404).json({ status: 404, message: 'Service not found' });
    }

    res.json({
      status: 200,
      data: service
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
