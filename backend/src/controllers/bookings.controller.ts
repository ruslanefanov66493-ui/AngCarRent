import { Request, Response } from 'express';
import { getDb } from '../db/init';

interface Booking {
  id: number;
  userId: number;
  carId: number;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: string;
  review?: string;
  rating?: number;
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

/**
 * Проверяет, доступен ли автомобиль на указанные даты
 * @param carId ID автомобиля
 * @param startDate Дата начала бронирования
 * @param endDate Дата окончания бронирования
 * @param excludeBookingId ID бронирования, которое нужно исключить из проверки (для обновления)
 * @returns true если автомобиль доступен, false если занят
 */
const isCarAvailableForDates = (carId: number, startDate: string, endDate: string, excludeBookingId?: number): boolean => {
  try {
    // Получаем все подтвержденные бронирования для этого автомобиля
    let query = `
      SELECT startDate, endDate 
      FROM bookings 
      WHERE carId = ? AND status IN ('CONFIRMED', 'PENDING')
    `;
    const params: any[] = [carId];

    // Исключаем текущее бронирование при обновлении
    if (excludeBookingId) {
      query += ' AND id != ?';
      params.push(excludeBookingId);
    }

    const existingBookings = db.prepare(query).all(...params) as { startDate: string; endDate: string }[];

    const requestStart = new Date(startDate);
    const requestEnd = new Date(endDate);

    // Проверяем пересечение с каждым существующим бронированием
    for (const booking of existingBookings) {
      const bookingStart = new Date(booking.startDate);
      const bookingEnd = new Date(booking.endDate);

      // Проверяем пересечение дат
      // Пересечение есть, если:
      // - начало запроса попадает в период существующего бронирования
      // - конец запроса попадает в период существующего бронирования  
      // - запрос полностью покрывает существующее бронирование
      const hasOverlap = (
        (requestStart >= bookingStart && requestStart < bookingEnd) ||
        (requestEnd > bookingStart && requestEnd <= bookingEnd) ||
        (requestStart <= bookingStart && requestEnd >= bookingEnd)
      );

      if (hasOverlap) {
        console.log(`Date overlap found: requested ${startDate}-${endDate} overlaps with existing ${booking.startDate}-${booking.endDate}`);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Error checking car availability:', error);
    return false;
  }
};

export const createBooking = async (req: Request, res: Response) => {
  try {
    const { carId, startDate, endDate } = req.body;
    const userId = req.user?.userId;

    if (!carId || !startDate || !endDate) {
      return res.status(400).json({ message: 'Все поля обязательны для заполнения' });
    }

    // Проверяем, что даты корректны
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start >= end) {
      return res.status(400).json({ message: 'Дата окончания должна быть позже даты начала' });
    }

    if (start < new Date()) {
      return res.status(400).json({ message: 'Дата начала не может быть в прошлом' });
    }

    // Проверяем, существует ли автомобиль и доступен ли он в принципе
    const car = db.prepare('SELECT * FROM cars WHERE id = ? AND status = ?').get(carId, 'AVAILABLE') as Car | undefined;
    if (!car) {
      return res.status(400).json({ message: 'Автомобиль не найден или недоступен' });
    }

    // Проверяем доступность автомобиля на указанные даты
    if (!isCarAvailableForDates(carId, startDate, endDate)) {
      return res.status(400).json({ message: 'Автомобиль уже забронирован на указанные даты' });
    }

    // Вычисляем общую стоимость
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const totalPrice = days * car.pricePerDay;

    // Создаем бронирование со статусом PENDING (ожидает подтверждения админа)
    const result = db.prepare(`
      INSERT INTO bookings (userId, carId, startDate, endDate, totalPrice, status)
      VALUES (?, ?, ?, ?, ?, 'PENDING')
      RETURNING *
    `).get(userId, carId, startDate, endDate, totalPrice) as Booking;

    console.log('Booking created with PENDING status:', result);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({ message: 'Ошибка при создании бронирования' });
  }
};

// Функция для определения доступных действий для бронирования
const getAvailableActions = (status: string) => {
  const actions = [];
  
  switch (status) {
    case 'PENDING':
      actions.push('cancel', 'complete');
      break;
    case 'CONFIRMED':
      actions.push('cancel', 'complete');
      break;
    case 'COMPLETED':
      // Никаких действий для завершенных бронирований
      break;
    case 'CANCELLED':
      // Никаких действий для отмененных бронирований
      break;
  }
  
  return actions;
};

export const getUserBookings = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    console.log('Getting bookings for user:', userId);

    const bookings = db.prepare(`
      SELECT b.*, 
             c.id as carId, c.brand, c.model, c.year, c.licensePlate, c.pricePerDay, c.status as carStatus
      FROM bookings b
      LEFT JOIN cars c ON b.carId = c.id
      WHERE b.userId = ?
      ORDER BY b.id DESC
    `).all(userId);

    console.log('Raw bookings from DB:', bookings);

    // Преобразуем данные в формат, ожидаемый фронтендом
    const formattedBookings = bookings.map((booking: any) => ({
      id: booking.id,
      userId: booking.userId,
      carId: booking.carId,
      startDate: booking.startDate,
      endDate: booking.endDate,
      totalPrice: booking.totalPrice,
      status: booking.status.toLowerCase(),
      review: booking.review,
      rating: booking.rating,
      availableActions: getAvailableActions(booking.status), // Добавляем доступные действия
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

    console.log('User bookings formatted:', JSON.stringify(formattedBookings, null, 2));
    res.json(formattedBookings);
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    res.status(500).json({ message: 'Ошибка при получении бронирований' });
  }
};

export const completeBooking = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { review } = req.body;
    const userId = req.user?.userId;

    // Проверяем, принадлежит ли бронирование пользователю
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ? AND userId = ?').get(id, userId) as Booking | undefined;
    if (!booking) {
      return res.status(404).json({ message: 'Бронирование не найдено' });
    }

    // Проверяем, что бронирование можно завершить
    if (booking.status !== 'PENDING' && booking.status !== 'CONFIRMED') {
      return res.status(400).json({ message: 'Бронирование нельзя завершить в текущем статусе' });
    }

    // Обновляем бронирование
    const result = db.prepare(`
      UPDATE bookings 
      SET status = 'COMPLETED', review = ?
      WHERE id = ?
      RETURNING *
    `).get(review || null, id) as Booking;

    // Больше не изменяем статус автомобиля - доступность проверяется по датам

    console.log('Booking completed:', result);
    res.json(result);
  } catch (error) {
    console.error('Error completing booking:', error);
    res.status(500).json({ message: 'Ошибка при завершении бронирования' });
  }
};

export const cancelBooking = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    // Проверяем, принадлежит ли бронирование пользователю
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ? AND userId = ?').get(id, userId) as Booking | undefined;
    if (!booking) {
      return res.status(404).json({ message: 'Бронирование не найдено' });
    }

    // Проверяем, что бронирование можно отменить
    if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
      return res.status(400).json({ message: 'Бронирование нельзя отменить в текущем статусе' });
    }

    // Обновляем статус бронирования
    const result = db.prepare(`
      UPDATE bookings 
      SET status = 'CANCELLED'
      WHERE id = ?
      RETURNING *
    `).get(id) as Booking;

    // Больше не изменяем статус автомобиля - доступность проверяется по датам

    console.log('Booking cancelled:', result);
    res.json(result);
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({ message: 'Ошибка при отмене бронирования' });
  }
}; 