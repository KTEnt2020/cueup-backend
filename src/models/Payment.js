/**
 * Payment Model
 * Stripe payment records
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Payment = sequelize.define('Payment', {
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
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    platform: {
      type: DataTypes.ENUM('stripe', 'paypal'),
      defaultValue: 'stripe'
    },
    stripeChargeId: DataTypes.STRING,
    stripePaymentIntentId: DataTypes.STRING,
    status: {
      type: DataTypes.ENUM('pending', 'processing', 'succeeded', 'failed', 'refunded'),
      defaultValue: 'pending'
    },
    paymentMethod: DataTypes.JSON,
    receipt: DataTypes.STRING,
    refundId: DataTypes.STRING,
    refundAmount: DataTypes.DECIMAL(10, 2),
    refundReason: DataTypes.STRING,
    metadata: DataTypes.JSON,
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

  return Payment;
};
