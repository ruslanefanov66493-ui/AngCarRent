const express = require('express');
const router = express.Router();
const { Payment, Booking } = require('../models');
const { auth, isAdmin } = require('../middleware/auth');

// Get all payments (admin only)
router.get('/', [auth, isAdmin], async (req, res) => {
  try {
    const payments = await Payment.findAll({
      include: [{ model: Booking }]
    });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching payments', error: error.message });
  }
});

// Get payment by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const payment = await Payment.findByPk(req.params.id, {
      include: [{ model: Booking }]
    });
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    
    // Check if user owns the booking or is admin
    const booking = await Booking.findByPk(payment.BookingId);
    if (booking.UserId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching payment', error: error.message });
  }
});

// Create payment for booking
router.post('/', auth, async (req, res) => {
  try {
    const { bookingId, paymentMethod } = req.body;
    
    // Check if booking exists
    const booking = await Booking.findByPk(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    
    // Check if user owns the booking
    if (booking.UserId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Check if payment already exists
    const existingPayment = await Payment.findOne({ where: { BookingId: bookingId } });
    if (existingPayment) {
      return res.status(400).json({ message: 'Payment already exists for this booking' });
    }

    const payment = await Payment.create({
      amount: booking.totalPrice,
      paymentMethod,
      BookingId: bookingId,
      status: 'pending'
    });

    res.status(201).json(payment);
  } catch (error) {
    res.status(500).json({ message: 'Error creating payment', error: error.message });
  }
});

// Update payment status (admin only)
router.patch('/:id/status', [auth, isAdmin], async (req, res) => {
  try {
    const { status } = req.body;
    const payment = await Payment.findByPk(req.params.id);
    
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    await payment.update({ status });
    
    // If payment is completed, update booking status
    if (status === 'completed') {
      const booking = await Booking.findByPk(payment.BookingId);
      if (booking) {
        await booking.update({ status: 'confirmed' });
      }
    }

    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: 'Error updating payment', error: error.message });
  }
});

module.exports = router; 