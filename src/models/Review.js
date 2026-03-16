/**
 * Review Model
 * Customer reviews and ratings for barbers
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Review = sequelize.define('Review', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    appointmentId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Appointments',
        key: 'id'
      }
    },
    customerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    barberId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Barbers',
        key: 'userId'
      }
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1, max: 5 }
    },
    comment: DataTypes.TEXT,
    isAnonymous: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    cleanliness: DataTypes.INTEGER,
    communication: DataTypes.INTEGER,
    valueForMoney: DataTypes.INTEGER,
    ambiance: DataTypes.INTEGER,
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

  return Review;
};
