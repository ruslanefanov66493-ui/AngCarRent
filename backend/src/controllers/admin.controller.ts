import { Request, Response } from 'express';
import { getDb } from '../db/init';

interface User {
  id: number;
  login: string;
  password: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  role: string;
  status: string;
}

interface Car {
  id: number;
  brand: string;
  model: string;
  year: number;
  licensePlate: string;
  pricePerDay: number;
  status: string;
}

const db = getDb();

// Cars
export const getCars = async (req: Request, res: Response) => {
  try {
    const cars = db.prepare('SELECT * FROM cars').all() as Car[];
    res.json(cars);
  } catch (error) {
    console.error('Error fetching cars:', error);
    res.status(500).json({ message: 'Ошибка при получении списка автомобилей' });
  }
};

export const createCar = async (req: Request, res: Response) => {
  try {
    const { brand, model, year, licensePlate, pricePerDay } = req.body;

    console.log('Creating car with data:', { brand, model, year, licensePlate, pricePerDay });

    if (!brand || !model || !year || !licensePlate || !pricePerDay) {
      return res.status(400).json({ message: 'Все поля обязательны для заполнения' });
    }

    const car = db.prepare(`
      INSERT INTO cars (brand, model, year, licensePlate, pricePerDay, status)
      VALUES (?, ?, ?, ?, ?, 'AVAILABLE')
      RETURNING *
    `).get(brand, model, year, licensePlate, pricePerDay) as Car;

    console.log('Car created with status:', car.status);

    res.status(201).json(car);
  } catch (error) {
    console.error('Error creating car:', error);
    res.status(500).json({ message: 'Ошибка при создании автомобиля' });
  }
};

export const updateCar = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { brand, model, year, licensePlate, pricePerDay, status } = req.body;

    if (!brand || !model || !year || !licensePlate || !pricePerDay) {
      return res.status(400).json({ message: 'Все поля обязательны для заполнения' });
    }

    const car = db.prepare(`
      UPDATE cars 
      SET brand = ?, model = ?, year = ?, licensePlate = ?, pricePerDay = ?, status = ?
      WHERE id = ?
      RETURNING *
    `).get(brand, model, year, licensePlate, pricePerDay, status || 'AVAILABLE', id) as Car;

    if (!car) {
      return res.status(404).json({ message: 'Автомобиль не найден' });
    }

    res.json(car);
  } catch (error) {
    console.error('Error updating car:', error);
    res.status(500).json({ message: 'Ошибка при обновлении автомобиля' });
  }
};

export const deleteCar = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = db.prepare('DELETE FROM cars WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ message: 'Автомобиль не найден' });
    }
    res.json({ message: 'Автомобиль успешно удален' });
  } catch (error) {
    console.error('Error deleting car:', error);
    res.status(500).json({ message: 'Ошибка при удалении автомобиля' });
  }
};

// Bookings
export const getBookings = async (req: Request, res: Response) => {
  try {
    const bookings = db.prepare(`
      SELECT b.*, 
             u.id as userId, u.login as userLogin, u.firstName as userFirstName, u.lastName as userLastName, u.email as userEmail,
             c.id as carId, c.brand, c.model, c.year, c.licensePlate, c.pricePerDay, c.status as carStatus
      FROM bookings b
      LEFT JOIN users u ON b.userId = u.id
      LEFT JOIN cars c ON b.carId = c.id
      ORDER BY b.id DESC
    `).all();

    // Преобразуем данные в формат, ожидаемый фронтендом
    const formattedBookings = bookings.map((booking: any) => ({
      id: booking.id,
      userId: booking.userId,
      carId: booking.carId,
      startDate: booking.startDate,
      endDate: booking.endDate,
      totalPrice: booking.totalPrice,
      status: booking.status,
      review: booking.review,
      rating: booking.rating,
      user: booking.userId ? {
        id: booking.userId,
        login: booking.userLogin,
        firstName: booking.userFirstName,
        lastName: booking.userLastName,
        email: booking.userEmail
      } : null,
      car: booking.carId ? {
        id: booking.carId,
        brand: booking.brand,
        model: booking.model,
        year: booking.year,
        licensePlate: booking.licensePlate,
        pricePerDay: booking.pricePerDay,
        status: booking.carStatus
      } : null
    }));

    console.log('Admin bookings formatted:', formattedBookings);
    res.json(formattedBookings);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ message: 'Ошибка при получении списка бронирований' });
  }
};

export const updateBookingStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: 'Статус обязателен' });
    }

    // Получаем текущее бронирование
    const currentBooking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as any;
    if (!currentBooking) {
      return res.status(404).json({ message: 'Бронирование не найдено' });
    }

    // Обновляем статус бронирования
    const result = db.prepare(`
      UPDATE bookings 
      SET status = ?
      WHERE id = ?
      RETURNING *
    `).get(status.toUpperCase(), id);

    if (!result) {
      return res.status(404).json({ message: 'Бронирование не найдено' });
    }

    // Больше не изменяем статус автомобиля - доступность проверяется по датам
    // Автомобиль остается AVAILABLE, но может быть занят на определенные даты

    console.log('Booking status updated by admin:', result);
    res.json(result);
  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({ message: 'Ошибка при обновлении статуса бронирования' });
  }
};

// Users
export const getUsers = async (req: Request, res: Response) => {
  try {
    const users = db.prepare('SELECT id, login, email, firstName, lastName, phone, role, status FROM users WHERE role != ?')
      .all('ADMIN') as Omit<User, 'password'>[];

    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Ошибка при получении списка пользователей' });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    console.log(`DELETE request for user ID: ${id}`);
    console.log('Request user:', req.user);
    
    // Проверяем, что пользователь существует и не является админом
    const user = db.prepare('SELECT * FROM users WHERE id = ? AND role != ?').get(id, 'ADMIN');
    console.log('Found user to delete:', user);
    
    if (!user) {
      console.log('User not found or is admin');
      return res.status(404).json({ message: 'Пользователь не найден или является администратором' });
    }

    // Получаем все активные бронирования пользователя
    const activeBookings = db.prepare(`
      SELECT carId FROM bookings 
      WHERE userId = ? AND status IN ('PENDING', 'CONFIRMED')
    `).all(id);

    // Освобождаем автомобили от активных бронирований
    for (const booking of activeBookings as any[]) {
      db.prepare('UPDATE cars SET status = ? WHERE id = ?').run('AVAILABLE', booking.carId);
      console.log(`Freed car ${booking.carId} from deleted user's booking`);
    }

    // Удаляем все бронирования пользователя
    const deleteBookingsResult = db.prepare('DELETE FROM bookings WHERE userId = ?').run(id);
    console.log(`Deleted ${deleteBookingsResult.changes} bookings for user ${id}`);

    // Затем удаляем самого пользователя
    const deleteUserResult = db.prepare('DELETE FROM users WHERE id = ? AND role != ?').run(id, 'ADMIN');
    
    if (deleteUserResult.changes === 0) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    console.log(`User ${id} deleted successfully`);
    res.json({ message: 'Пользователь успешно удален' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Ошибка при удалении пользователя' });
  }
};

// Reviews
export const getReviews = async (req: Request, res: Response) => {
  try {
    const reviews = db.prepare(`
      SELECT b.id, b.review, b.endDate,
             u.id as userId, u.login as userLogin, u.firstName as userFirstName, u.lastName as userLastName, u.email as userEmail,
             c.id as carId, c.brand, c.model, c.year, c.licensePlate
      FROM bookings b
      LEFT JOIN users u ON b.userId = u.id
      LEFT JOIN cars c ON b.carId = c.id
      WHERE b.review IS NOT NULL AND b.review != ''
      ORDER BY b.id DESC
    `).all();

    // Преобразуем данные в формат, ожидаемый фронтендом
    const formattedReviews = reviews.map((review: any) => ({
      id: review.id,
      review: review.review,
      endDate: review.endDate,
      user: review.userId ? {
        id: review.userId,
        login: review.userLogin,
        firstName: review.userFirstName,
        lastName: review.userLastName,
        email: review.userEmail
      } : null,
      car: review.carId ? {
        id: review.carId,
        brand: review.brand,
        model: review.model,
        year: review.year,
        licensePlate: review.licensePlate
      } : null
    }));

    console.log('Admin reviews formatted:', formattedReviews);
    res.json(formattedReviews);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ message: 'Ошибка при получении списка отзывов' });
  }
}; 