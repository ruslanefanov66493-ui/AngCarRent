import { Router } from 'express';
import { createBooking, getUserBookings, completeBooking, cancelBooking } from '../controllers/bookings.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// Защищенные маршруты
router.use(authenticateToken);

// Маршруты для пользователя
router.post('/', createBooking);
router.get('/', getUserBookings);
router.put('/:id/complete', completeBooking);
router.put('/:id/cancel', cancelBooking);

export default router; 