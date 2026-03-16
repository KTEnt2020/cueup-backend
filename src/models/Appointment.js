/**
 * Appointment Model
 * Booking records between customers and barbers
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Appointment = sequelize.define('Appointment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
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
    serviceIds: {
      type: DataTypes.ARRAY(DataTypes.UUID),
      allowNull: false
    },
    scheduledAt: {
      type: DataTypes.DATE,
      allowNull: false
    },
    duration: {
      type: DataTypes.INTEGER, // minutes
      allowNull: false
    },
    totalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'completed', 'cancelled', 'no-show'),
      defaultValue: 'pending'
    },
    paymentStatus: {
      type: DataTypes.ENUM('pending', 'completed', 'failed', 'refunded'),
      defaultValue: 'pending'
    },
    notes: {
      type: DataTypes.TEXT
    },
    cancellationReason: {
      type: DataTypes.STRING
    },
    cancelledBy: {
      type: DataTypes.ENUM('customer', 'barber', 'admin')
    },
    cancelledAt: DataTypes.DATE,
    reminderSentAt: DataTypes.DATE,
    completedAt: DataTypes.DATE,
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    timestamps: true,
    paranoid: true
  });

  return Appointment;
};
