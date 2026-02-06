import { Router } from 'express';
import { getAllUsers, updateUserStatus, getUserProfile, updateUserProfile } from '../controllers/users.controller';
import { authenticateToken, isAdmin } from '../middleware/auth.middleware';

const router = Router();

// Защищенные маршруты
router.use(authenticateToken);

// Маршруты для администратора
router.get('/all', isAdmin, getAllUsers);
router.put('/:id/status', isAdmin, updateUserStatus);

// Маршруты для профиля пользователя
router.get('/profile', getUserProfile);
router.put('/profile', updateUserProfile);

export default router; 