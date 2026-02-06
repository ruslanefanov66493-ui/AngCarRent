import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/init';

// Интерфейс для пользователя из базы данных
interface User {
  id: number;
  login: string;
  password: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  status: string;
}

const db = getDb();

// Интерфейс для данных в JWT токене
interface TokenPayload {
  userId: number;
  role: string;
}

// Расширяем интерфейс Request для добавления информации о пользователе
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/**
 * Middleware для проверки JWT токена
 * Проверяет наличие и валидность токена в заголовке Authorization
 */
export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Извлекаем токен из заголовка Authorization
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ message: 'Требуется авторизация' });
    }

    // Проверяем и декодируем JWT токен
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your-secret-key'
    ) as TokenPayload;

    // Добавляем информацию о пользователе в объект запроса
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Недействительный токен' });
  }
};

/**
 * Middleware для проверки прав администратора
 * Должен использоваться после authenticateToken
 */
export const isAdmin = (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Требуется авторизация' });
    }

    // Получаем актуальную информацию о пользователе из базы данных
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.userId) as User | undefined;

    if (!user || user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Доступ запрещен. Требуются права администратора' });
    }

    next();
  } catch (error) {
    console.error('Error checking admin rights:', error);
    return res.status(500).json({ message: 'Ошибка при проверке прав доступа' });
  }
}; 