const { Sequelize } = require('sequelize');
const config = require('../config/database');

const sequelize = new Sequelize({
  dialect: config.dialect,
  storage: config.storage,
  logging: config.logging,
  pool: config.pool
});

// Define models
const Car = require('./car')(sequelize);
const User = require('./user')(sequelize);
const Booking = require('./booking')(sequelize);
const Payment = require('./payment')(sequelize);
const Review = require('./review')(sequelize);

// Define relationships
User.hasMany(Booking);
Booking.belongsTo(User);

Car.hasMany(Booking);
Booking.belongsTo(Car);

Booking.hasOne(Payment);
Payment.belongsTo(Booking);

User.hasMany(Review);
Review.belongsTo(User);

Car.hasMany(Review);
Review.belongsTo(Car);

module.exports = {
  sequelize,
  Car,
  User,
  Booking,
  Payment,
  Review
}; 