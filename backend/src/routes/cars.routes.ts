import { Router } from 'express';
import { getAllCars, getAvailableCars, createCar, updateCarStatus, getBookedCars, getCars, getCarById, checkCarAvailability } from '../controllers/cars.controller';
import { authenticateToken, isAdmin } from '../middleware/auth.middleware';

const router = Router();

// Защищенные маршруты
router.use(authenticateToken);

// Маршруты для администратора
router.post('/', isAdmin, createCar);
router.put('/:id/status', isAdmin, updateCarStatus);
router.get('/booked', isAdmin, getBookedCars);

// Общие маршруты
router.get('/', getAllCars);
router.get('/available', getAvailableCars);
router.get('/:id', getCarById);
router.get('/:id/availability', checkCarAvailability);

export default router; 