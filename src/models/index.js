/**
 * Models Index
 * Initialize all models with associations
 */

const { sequelize } = require('../config/database');

// Initialize all models
const User = require('./User')(sequelize);
const Barber = require('./Barber')(sequelize);
const Service = require('./Service')(sequelize);
const Appointment = require('./Appointment')(sequelize);
const Review = require('./Review')(sequelize);
const Payment = require('./Payment')(sequelize);
const Message = require('./Message')(sequelize);

// ===== Associations =====

// User associations
User.hasOne(Barber, { foreignKey: 'userId', as: 'barberProfile' });
Barber.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Barber associations
Barber.hasMany(Service, { foreignKey: 'barberId', as: 'services' });
Service.belongsTo(Barber, { foreignKey: 'barberId', as: 'barber' });

// Appointment associations
Appointment.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });
Appointment.belongsTo(Barber, { foreignKey: 'barberId', as: 'barber' });
User.hasMany(Appointment, { foreignKey: 'customerId', as: 'appointments' });
// Services through ServiceIds array - handled manually in routes due to ARRAY type

// Review associations
Review.belongsTo(Appointment, { foreignKey: 'appointmentId', as: 'appointment' });
Review.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });
Review.belongsTo(Barber, { foreignKey: 'barberId', as: 'barber' });
Appointment.hasOne(Review, { foreignKey: 'appointmentId', as: 'review' });

// Payment associations
Payment.belongsTo(Appointment, { foreignKey: 'appointmentId', as: 'appointment' });
Payment.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });
Payment.belongsTo(Barber, { foreignKey: 'barberId', as: 'barber' });
Appointment.hasOne(Payment, { foreignKey: 'appointmentId', as: 'payment' });

// Message associations
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'recipientId', as: 'recipient' });
Message.belongsTo(Appointment, { foreignKey: 'appointmentId', as: 'appointment' });
User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });
User.hasMany(Message, { foreignKey: 'recipientId', as: 'receivedMessages' });

module.exports = {
  sequelize,
  User,
  Barber,
  Service,
  Appointment,
  Review,
  Payment,
  Message
};
