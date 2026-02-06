import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import adminRoutes from './routes/admin.routes';
import carsRoutes from './routes/cars.routes';
import usersRoutes from './routes/users.routes';
import bookingsRoutes from './routes/bookings.routes';

// Создаем экземпляр Express приложения
const app = express();

// Настройка middleware
app.use(cors()); // Разрешаем кросс-доменные запросы
app.use(express.json()); // Парсинг JSON в теле запросов

// Логирование всех входящих запросов для отладки
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  console.log('Headers:', req.headers);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('Body:', req.body);
  }
  next();
});

// Настройка маршрутов API
app.use('/api/auth', authRoutes);        // Аутентификация и регистрация
app.use('/api/admin', adminRoutes);      // Административные функции
app.use('/api/cars', carsRoutes);        // Управление автомобилями
app.use('/api/users', usersRoutes);      // Управление профилем пользователя
app.use('/api/bookings', bookingsRoutes); // Управление бронированиями

// Настройка порта сервера
const PORT = process.env.PORT || 3002;

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export default app; 