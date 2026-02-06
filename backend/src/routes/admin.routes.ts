import { Router } from 'express';
import {
  getCars,
  createCar,
  updateCar,
  deleteCar,
  getBookings,
  updateBookingStatus,
  getUsers,
  deleteUser,
  getReviews
} from '../controllers/admin.controller';
import { authenticateToken, isAdmin } from '../middleware/auth.middleware';

const router = Router();

// Защита всех административных маршрутов
router.use('/', authenticateToken, isAdmin);

// Cars routes
router.get('/cars', getCars);
router.post('/cars', createCar);
router.put('/cars/:id', updateCar);
router.delete('/cars/:id', deleteCar);

// Bookings routes
router.get('/bookings', getBookings);
router.put('/bookings/:id/status', updateBookingStatus);

// Users routes
router.get('/users', getUsers);
router.delete('/users/:id', deleteUser);

// Reviews routes
router.get('/reviews', getReviews);

export default router; 