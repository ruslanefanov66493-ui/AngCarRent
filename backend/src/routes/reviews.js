const express = require('express');
const router = express.Router();
const { Review, Car, User } = require('../models');
const { auth, isAdmin } = require('../middleware/auth');

// Get all reviews
router.get('/', async (req, res) => {
  try {
    const reviews = await Review.findAll({
      where: { status: 'approved' },
      include: [
        { model: Car },
        { 
          model: User,
          attributes: ['id', 'firstName', 'lastName']
        }
      ]
    });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews', error: error.message });
  }
});

// Get reviews for a specific car
router.get('/car/:carId', async (req, res) => {
  try {
    const reviews = await Review.findAll({
      where: { 
        CarId: req.params.carId,
        status: 'approved'
      },
      include: [{ 
        model: User,
        attributes: ['id', 'firstName', 'lastName']
      }]
    });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews', error: error.message });
  }
});

// Get all reviews (including pending) for admin
router.get('/admin', [auth, isAdmin], async (req, res) => {
  try {
    const reviews = await Review.findAll({
      include: [
        { model: Car },
        { model: User }
      ]
    });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews', error: error.message });
  }
});

// Create review
router.post('/', auth, async (req, res) => {
  try {
    const { carId, rating, comment } = req.body;
    
    // Check if car exists
    const car = await Car.findByPk(carId);
    if (!car) {
      return res.status(404).json({ message: 'Car not found' });
    }

    const review = await Review.create({
      rating,
      comment,
      UserId: req.user.id,
      CarId: carId
    });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: 'Error creating review', error: error.message });
  }
});

// Update review status (admin only)
router.patch('/:id/status', [auth, isAdmin], async (req, res) => {
  try {
    const { status } = req.body;
    const review = await Review.findByPk(req.params.id);
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    await review.update({ status });
    res.json(review);
  } catch (error) {
    res.status(500).json({ message: 'Error updating review', error: error.message });
  }
});

// Delete review (admin only)
router.delete('/:id', [auth, isAdmin], async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }
    await review.destroy();
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting review', error: error.message });
  }
});

module.exports = router; 