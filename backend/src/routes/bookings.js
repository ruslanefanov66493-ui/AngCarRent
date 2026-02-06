const express = require('express');
const router = express.Router();
const { Booking, Car, User } = require('../models');
const { auth } = require('../middleware/auth');

// Get all bookings (for admin)
router.get('/', auth, async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      include: [
        { model: Car },
        { model: User }
      ]
    });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings', error: error.message });
  }
});

// Get user's bookings
router.get('/my', auth, async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      where: { UserId: req.user.id },
      include: [{ model: Car }]
    });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings', error: error.message });
  }
});

// Get booking by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, {
      include: [
        { model: Car },
        { model: User }
      ]
    });
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.UserId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching booking', error: error.message });
  }
});

// Create booking
router.post('/', auth, async (req, res) => {
  try {
    const { carId, startDate, endDate } = req.body;
    
    // Check if car exists and is available
    const car = await Car.findByPk(carId);
    if (!car || !car.available) {
      return res.status(400).json({ message: 'Car not available' });
    }

    // Calculate total price
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    const totalPrice = days * car.pricePerDay;

    const booking = await Booking.create({
      startDate,
      endDate,
      totalPrice,
      UserId: req.user.id,
      CarId: carId
    });

    // Update car availability
    await car.update({ available: false });

    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Error creating booking', error: error.message });
  }
});

// Update booking status
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findByPk(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.UserId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await booking.update({ status });
    
    // If booking is cancelled or completed, make car available again
    if (status === 'cancelled' || status === 'completed') {
      const car = await Car.findByPk(booking.CarId);
      if (car) {
        await car.update({ available: true });
      }
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Error updating booking', error: error.message });
  }
});

module.exports = router; 