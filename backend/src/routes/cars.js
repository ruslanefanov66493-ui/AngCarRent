const express = require('express');
const router = express.Router();
const { Car } = require('../models');
const { auth, isAdmin } = require('../middleware/auth');

// Get all cars
router.get('/', async (req, res) => {
  try {
    const cars = await Car.findAll();
    res.json(cars);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching cars', error: error.message });
  }
});

// Get car by ID
router.get('/:id', async (req, res) => {
  try {
    const car = await Car.findByPk(req.params.id);
    if (!car) {
      return res.status(404).json({ message: 'Car not found' });
    }
    res.json(car);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching car', error: error.message });
  }
});

// Create car (admin only)
router.post('/', [auth, isAdmin], async (req, res) => {
  try {
    const car = await Car.create(req.body);
    res.status(201).json(car);
  } catch (error) {
    res.status(500).json({ message: 'Error creating car', error: error.message });
  }
});

// Update car (admin only)
router.put('/:id', [auth, isAdmin], async (req, res) => {
  try {
    const car = await Car.findByPk(req.params.id);
    if (!car) {
      return res.status(404).json({ message: 'Car not found' });
    }
    await car.update(req.body);
    res.json(car);
  } catch (error) {
    res.status(500).json({ message: 'Error updating car', error: error.message });
  }
});

// Delete car (admin only)
router.delete('/:id', [auth, isAdmin], async (req, res) => {
  try {
    const car = await Car.findByPk(req.params.id);
    if (!car) {
      return res.status(404).json({ message: 'Car not found' });
    }
    await car.destroy();
    res.json({ message: 'Car deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting car', error: error.message });
  }
});

module.exports = router; 