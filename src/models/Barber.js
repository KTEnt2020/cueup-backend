/**
 * Barber Profile Model
 * Extended profile for users with barber role
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Barber = sequelize.define('Barber', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    bio: {
      type: DataTypes.TEXT
    },
    yearsExperience: {
      type: DataTypes.INTEGER,
      validate: { min: 0 }
    },
    specialty: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: []
    },
    hourlyRate: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: { min: 0 }
    },
    location: {
      type: DataTypes.JSON, // { latitude, longitude, address, city, state, zip }
      allowNull: false
    },
    availability: {
      type: DataTypes.JSON, // { monday: { start: "09:00", end: "17:00" }, ... }
      defaultValue: {}
    },
    portfolioImages: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: []
    },
    averageRating: {
      type: DataTypes.DECIMAL(3, 2),
      defaultValue: 0
    },
    totalReviews: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    totalAppointments: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    stripeConnectId: {
      type: DataTypes.STRING
    },
    businessName: {
      type: DataTypes.STRING
    },
    taxId: {
      type: DataTypes.STRING
    },
    bankAccount: {
      type: DataTypes.JSON // Encrypted stripe bank info
    },
    status: {
      type: DataTypes.ENUM('available', 'unavailable', 'on_break'),
      defaultValue: 'unavailable'
    },
    statusMessage: {
      type: DataTypes.STRING,
      defaultValue: null
    },
    statusUpdatedAt: {
      type: DataTypes.DATE
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    timestamps: true
  });

  return Barber;
};
