import { Request, Response } from 'express';
import { getDb } from '../db/init';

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

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = db.prepare('SELECT id, login, email, firstName, lastName, role, status FROM users').all() as Omit<User, 'password'>[];
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Ошибка при получении списка пользователей' });
  }
};

export const updateUserStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['ACTIVE', 'BLOCKED'].includes(status)) {
      return res.status(400).json({ message: 'Недопустимый статус' });
    }

    const result = db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);

    if (result.changes === 0) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    const updatedUser = db.prepare('SELECT id, login, email, firstName, lastName, role, status FROM users WHERE id = ?')
      .get(id) as Omit<User, 'password'>;

    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ message: 'Ошибка при обновлении статуса пользователя' });
  }
};

export const getUserProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;

    const user = db.prepare('SELECT id, login, email, firstName, lastName, role FROM users WHERE id = ?')
      .get(userId) as Omit<User, 'password' | 'status'>;

    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ message: 'Ошибка при получении профиля пользователя' });
  }
};

export const updateUserProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { firstName, lastName, email } = req.body;

    // Проверяем, не занят ли email другим пользователем
    if (email) {
      const existingUser = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?')
        .get(email, userId) as { id: number } | undefined;

      if (existingUser) {
        return res.status(400).json({ message: 'Этот email уже используется' });
      }
    }

    const result = db.prepare(`
      UPDATE users 
      SET firstName = ?, lastName = ?, email = ?
      WHERE id = ?
    `).run(firstName, lastName, email, userId);

    if (result.changes === 0) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    const updatedUser = db.prepare('SELECT id, login, email, firstName, lastName, role FROM users WHERE id = ?')
      .get(userId) as Omit<User, 'password' | 'status'>;

    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({ message: 'Ошибка при обновлении профиля пользователя' });
  }
}; 