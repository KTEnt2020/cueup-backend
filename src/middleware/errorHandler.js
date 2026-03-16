/**
 * Global Error Handler Middleware
 */

const errorHandler = (err, req, res, next) => {
  const NODE_ENV = process.env.NODE_ENV || 'development';
  
  // Default error
  let error = {
    status: err.status || 500,
    message: err.message || 'Internal Server Error',
    ...(NODE_ENV === 'development' && { stack: err.stack })
  };

  // Sequelize validation error
  if (err.name === 'SequelizeValidationError') {
    error.status = 400;
    error.message = 'Validation Error';
    error.errors = err.errors.map(e => ({
      field: e.path,
      message: e.message
    }));
  }

  // Sequelize unique constraint error
  if (err.name === 'SequelizeUniqueConstraintError') {
    error.status = 409;
    error.message = 'Resource already exists';
    error.field = err.errors[0]?.path;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.status = 401;
    error.message = 'Invalid token';
  }

  if (err.name === 'TokenExpiredError') {
    error.status = 401;
    error.message = 'Token expired';
  }

  // Custom API errors
  if (err.isCustom) {
    error.status = err.status || 400;
    error.message = err.message;
  }

  console.error(`[${new Date().toISOString()}] Error:`, {
    status: error.status,
    message: error.message,
    path: req.path,
    method: req.method,
    ...(NODE_ENV === 'development' && { stack: err.stack })
  });

  res.status(error.status).json(error);
};

module.exports = errorHandler;
