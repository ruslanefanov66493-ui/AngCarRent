import { Router } from 'express';
import authRoutes from './auth.routes';
import carsRoutes from './cars.routes';
import bookingsRoutes from './bookings.routes';
import usersRoutes from './users.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/cars', carsRoutes);
router.use('/bookings', bookingsRoutes);
router.use('/users', usersRoutes);

export default router; 