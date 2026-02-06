import { Request, Response } from 'express';
import { getDb } from '../db/init';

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


const isCarAvailableForDates = (carId: number, startDate: string, endDate: string): boolean => {
  try {
    // Получаем все подтвержденные и ожидающие бронирования для этого автомобиля
    const existingBookings = db.prepare(`
      SELECT startDate, endDate 
      FROM bookings 
      WHERE carId = ? AND status IN ('CONFIRMED', 'PENDING')
    `).all(carId) as { startDate: string; endDate: string }[];

    const requestStart = new Date(startDate);
    const requestEnd = new Date(endDate);

    for (const booking of existingBookings) {
      const bookingStart = new Date(booking.startDate);
      const bookingEnd = new Date(booking.endDate);

      const hasOverlap = (
        (requestStart >= bookingStart && requestStart < bookingEnd) ||
        (requestEnd > bookingStart && requestEnd <= bookingEnd) ||
        (requestStart <= bookingStart && requestEnd >= bookingEnd)
      );

      if (hasOverlap) {
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Error checking car availability:', error);
    return false;
  }
};

export const getAllCars = (req: Request, res: Response) => {
  try {
    const cars = db.prepare('SELECT * FROM cars').all() as Car[];
    console.log('All cars:', cars);
    
    const carsWithAvailable = cars.map(car => ({
      ...car,
      available: car.status === 'AVAILABLE'
    }));
    
    console.log('Cars with available field:', carsWithAvailable);
    res.json(carsWithAvailable);
  } catch (error) {
    console.error('Error fetching cars:', error);
    res.status(500).json({ message: 'Ошибка при получении списка автомобилей' });
  }
};

export const getAvailableCars = (req: Request, res: Response) => {
  try {
    const cars = db.prepare('SELECT * FROM cars WHERE status = ?').all('AVAILABLE') as Car[];
    console.log('Available cars:', cars);
    
    // Добавляем поле available для совместимости с фронтендом
    const carsWithAvailable = cars.map(car => ({
      ...car,
      available: car.status === 'AVAILABLE'
    }));
    
    console.log('Available cars with available field:', carsWithAvailable);
    res.json(carsWithAvailable);
  } catch (error) {
    console.error('Error fetching available cars:', error);
    res.status(500).json({ message: 'Ошибка при получении списка доступных автомобилей' });
  }
};

export const getBookedCars = (req: Request, res: Response) => {
  try {
    const cars = db.prepare(`
      SELECT c.*, b.startDate, b.endDate, b.status as bookingStatus, 
             u.firstName, u.lastName, u.email
      FROM cars c
      JOIN bookings b ON c.id = b.carId
      JOIN users u ON b.userId = u.id
      WHERE b.status = ?
    `).all('PENDING');
    console.log('Booked cars:', cars);
    res.json(cars);
  } catch (error) {
    console.error('Error fetching booked cars:', error);
    res.status(500).json({ message: 'Ошибка при получении списка забронированных автомобилей' });
  }
};

export const createCar = (req: Request, res: Response) => {
  try {
    const { brand, model, year, licensePlate, pricePerDay } = req.body;

    console.log('Creating car in cars controller with data:', { brand, model, year, licensePlate, pricePerDay });

    const result = db.prepare(`
      INSERT INTO cars (brand, model, year, licensePlate, pricePerDay, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(brand, model, year, licensePlate, pricePerDay, 'AVAILABLE');

    const car = db.prepare('SELECT * FROM cars WHERE id = ?')
      .get(result.lastInsertRowid) as Car;

    console.log('Car created in cars controller with status:', car.status);

    res.status(201).json(car);
  } catch (error) {
    console.error('Error creating car:', error);
    res.status(500).json({ message: 'Ошибка при создании автомобиля' });
  }
};

export const updateCarStatus = (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    console.log('Updating car status:', { id, status });

    const result = db.prepare('UPDATE cars SET status = ? WHERE id = ?')
      .run(status, id);

    if (result.changes === 0) {
      return res.status(404).json({ message: 'Автомобиль не найден' });
    }

    const car = db.prepare('SELECT * FROM cars WHERE id = ?').get(id) as Car;
    console.log('Car status updated:', car);
    res.json(car);
  } catch (error) {
    console.error('Error updating car status:', error);
    res.status(500).json({ message: 'Ошибка при обновлении статуса автомобиля' });
  }
};

export const getCars = async (req: Request, res: Response) => {
  try {
    const cars = db.prepare('SELECT * FROM cars WHERE status = ?').all('AVAILABLE') as Car[];
    res.json(cars);
  } catch (error) {
    console.error('Error fetching cars:', error);
    res.status(500).json({ message: 'Ошибка при получении списка автомобилей' });
  }
};

export const getCarById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const car = db.prepare('SELECT * FROM cars WHERE id = ? AND status = ?').get(id, 'AVAILABLE') as Car | undefined;
    
    if (!car) {
      return res.status(404).json({ message: 'Автомобиль не найден' });
    }
    
    res.json(car);
  } catch (error) {
    console.error('Error fetching car:', error);
    res.status(500).json({ message: 'Ошибка при получении автомобиля' });
  }
};

/**
 * Проверяет доступность автомобиля на указанные даты
 * GET /api/cars/:id/availability?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 */
export const checkCarAvailability = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'Необходимо указать даты начала и окончания' });
    }

    // Проверяем, существует ли автомобиль
    const car = db.prepare('SELECT * FROM cars WHERE id = ? AND status = ?').get(id, 'AVAILABLE') as Car | undefined;
    if (!car) {
      return res.status(404).json({ message: 'Автомобиль не найден или недоступен' });
    }

    // Проверяем доступность на указанные даты
    const isAvailable = isCarAvailableForDates(parseInt(id as string), startDate as string, endDate as string);

    // Получаем все существующие бронирования для информации
    const existingBookings = db.prepare(`
      SELECT startDate, endDate, status
      FROM bookings 
      WHERE carId = ? AND status IN ('CONFIRMED', 'PENDING')
      ORDER BY startDate
    `).all(id);

    res.json({
      carId: parseInt(id as string),
      isAvailable,
      requestedPeriod: {
        startDate: startDate as string,
        endDate: endDate as string
      },
      existingBookings
    });
  } catch (error) {
    console.error('Error checking car availability:', error);
    res.status(500).json({ message: 'Ошибка при проверке доступности автомобиля' });
  }
}; 