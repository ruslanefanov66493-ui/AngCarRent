import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/init';

// Интерфейс для пользователя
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
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export const checkAdmin = async (req: Request, res: Response) => {
  try {
    const admin = db.prepare('SELECT * FROM users WHERE role = ?').get('ADMIN') as User | undefined;
    return res.json({ exists: !!admin });
  } catch (error) {
    console.error('Error checking admin:', error);
    return res.status(500).json({ message: 'Ошибка при проверке администратора' });
  }
};

export const initAdmin = async (req: Request, res: Response) => {
  try {
    // Проверить, существует ли уже администратор
    const adminExists = db.prepare('SELECT * FROM users WHERE role = ?').get('ADMIN') as User | undefined;

    if (adminExists) {
      return res.status(400).json({ message: 'Администратор уже существует' });
    }

    // Создать пароль администратора
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Создать администратора
    const result = db.prepare(`
      INSERT INTO users (login, password, email, firstName, lastName, role, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('admin', 'admin@example.com', hashedPassword, 'Admin', 'User', 'ADMIN', 'ACTIVE');

    const admin = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as User;

    res.status(201).json({
      message: 'Администратор успешно создан',
      admin: {
        id: admin.id,
        login: admin.login,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        role: admin.role
      }
    });
  } catch (error) {
    console.error('Error creating admin:', error);
    res.status(500).json({ message: 'Ошибка при создании администратора' });
  }
};

/**
 * Аутентификация пользователя
 * POST /api/auth/login
 */
export const login = async (req: Request, res: Response) => {
  try {
    const { login, password } = req.body;

    // Проверка обязательных полей
    if (!login || !password) {
      return res.status(400).json({ message: 'Логин и пароль обязательны' });
    }

    // Поиск пользователя в базе данных
    const user = db.prepare('SELECT * FROM users WHERE login = ?').get(login) as User | undefined;

    if (!user) {
      return res.status(401).json({ message: 'Неверный логин или пароль' });
    }

    // Проверка статуса пользователя
    if (user.status !== 'ACTIVE') {
      return res.status(401).json({ message: 'Аккаунт заблокирован' });
    }

    // Проверка пароля
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Неверный логин или пароль' });
    }

    // Создание JWT токена
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Подготовка данных пользователя для ответа (без пароля)
    const userResponse = {
      id: user.id,
      login: user.login,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      status: user.status
    };

    console.log('User logged in successfully:', userResponse);
    res.json({ token, user: userResponse });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Ошибка при входе в систему' });
  }
};

/**
 * Регистрация нового пользователя
 * POST /api/auth/register
 */
export const register = async (req: Request, res: Response) => {
  try {
    const { login, password, email, firstName, lastName } = req.body;

    // Проверка обязательных полей
    if (!login || !password) {
      return res.status(400).json({ message: 'Логин и пароль обязательны' });
    }

    // Проверка существования пользователя с таким логином
    const existingUser = db.prepare('SELECT id FROM users WHERE login = ?').get(login);
    if (existingUser) {
      return res.status(400).json({ message: 'Пользователь с таким логином уже существует' });
    }

    // Хеширование пароля для безопасного хранения
    const hashedPassword = await bcrypt.hash(password, 10);

    // Создание нового пользователя в базе данных
    const result = db.prepare(`
      INSERT INTO users (login, password, email, firstName, lastName, role, status)
      VALUES (?, ?, ?, ?, ?, 'USER', 'ACTIVE')
      RETURNING id, login, email, firstName, lastName, role, status
    `).get(login, hashedPassword, email, firstName, lastName) as Omit<User, 'password'>;

    console.log('User registered successfully:', result);
    res.status(201).json({ message: 'Пользователь успешно зарегистрирован', user: result });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Ошибка при регистрации пользователя' });
  }
}; 