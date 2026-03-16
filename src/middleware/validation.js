/**
 * Input Validation Middleware
 * Using express-validator for request validation
 */

const { body, param, query, validationResult } = require('express-validator');

/**
 * Validation result handler
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      status: 400,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

/**
 * Auth validation rules
 */
const validateSignUp = [
  body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
  handleValidationErrors
];

const validateSignIn = [
  body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors
];

/**
 * Barber validation rules
 */
const validateBarberProfile = [
  body('bio').optional().trim(),
  body('yearsExperience').optional().isInt({ min: 0 }).withMessage('Invalid years of experience'),
  body('hourlyRate').isDecimal().withMessage('Invalid hourly rate'),
  body('location').notEmpty().withMessage('Location is required'),
  body('specialty').optional().isArray().withMessage('Specialty must be an array'),
  handleValidationErrors
];

const validateService = [
  body('name').trim().notEmpty().withMessage('Service name is required'),
  body('price').isDecimal({ min: 0 }).withMessage('Invalid price'),
  body('duration').isInt({ min: 5 }).withMessage('Duration must be at least 5 minutes'),
  body('category').isIn(['haircut', 'shave', 'styling', 'coloring', 'beard', 'other']).withMessage('Invalid category'),
  handleValidationErrors
];

/**
 * Appointment validation rules
 */
const validateAppointment = [
  body('barberId').isUUID().withMessage('Invalid barber ID'),
  body('serviceIds').isArray({ min: 1 }).withMessage('At least one service is required'),
  body('scheduledAt').isISO8601().withMessage('Invalid date'),
  body('notes').optional().trim(),
  handleValidationErrors
];

const validateAppointmentUpdate = [
  body('status').optional().isIn(['pending', 'confirmed', 'completed', 'cancelled', 'no-show']).withMessage('Invalid status'),
  handleValidationErrors
];

/**
 * Review validation rules
 */
const validateReview = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().trim(),
  body('cleanliness').optional().isInt({ min: 1, max: 5 }),
  body('communication').optional().isInt({ min: 1, max: 5 }),
  body('valueForMoney').optional().isInt({ min: 1, max: 5 }),
  body('ambiance').optional().isInt({ min: 1, max: 5 }),
  handleValidationErrors
];

/**
 * Pagination validation
 */
const validatePagination = [
  query('page').optional().isInt({ min: 1 }).withMessage('Invalid page number'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateSignUp,
  validateSignIn,
  validateBarberProfile,
  validateService,
  validateAppointment,
  validateAppointmentUpdate,
  validateReview,
  validatePagination
};
