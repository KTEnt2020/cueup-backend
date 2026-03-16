/**
 * Sequelize Database Configuration
 * PostgreSQL connection with connection pooling
 */

const { Sequelize } = require('sequelize');
const path = require('path');

const DATABASE_URL = process.env.DATABASE_URL;
const NODE_ENV = process.env.NODE_ENV || 'development';

if (!DATABASE_URL && NODE_ENV === 'production') {
  throw new Error('DATABASE_URL environment variable is required in production');
}

// Parse connection string or use individual env vars
let sequelizeConfig = {
  logging: NODE_ENV === 'development' ? console.log : false,
  pool: {
    max: 10,
    min: 2,
    acquire: 30000,
    idle: 10000
  },
  dialect: 'postgres',
  protocol: 'postgres',
  dialectOptions: {
    ssl: NODE_ENV === 'production' ? { require: true, rejectUnauthorized: false } : false
  }
};

let sequelize;

if (DATABASE_URL) {
  sequelize = new Sequelize(DATABASE_URL, sequelizeConfig);
} else {
  sequelize = new Sequelize(
    process.env.DB_NAME || 'cueup_dev',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD || 'postgres',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      ...sequelizeConfig
    }
  );
}

module.exports = {
  sequelize,
  Sequelize,
  config: sequelizeConfig
};
