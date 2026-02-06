import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';
import path from 'path';
import fs from 'fs';

// Создаем директорию для базы данных, если она не существует
const dbDir = path.resolve(__dirname, '../../db');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Путь к файлу базы данных SQLite
const dbPath = path.resolve(dbDir, 'database.sqlite');
console.log('Database path:', dbPath);

// Создаем подключение к базе данных
const db = new Database(dbPath);

// Включаем поддержку внешних ключей для обеспечения целостности данных
db.pragma('foreign_keys = ON');

// Миграция: добавляем поле phone в таблицу users, если его нет
try {
  db.prepare('SELECT phone FROM users LIMIT 1').get();
} catch (error) {
  // Поле phone не существует, добавляем его
  console.log('Adding phone column to users table...');
  db.exec('ALTER TABLE users ADD COLUMN phone TEXT');
}

// Миграция: обновляем все автомобили со статусом BUSY на AVAILABLE
// так как теперь доступность проверяется по датам бронирований
try {
  const busyCarsCount = db.prepare('SELECT COUNT(*) as count FROM cars WHERE status = ?').get('BUSY') as { count: number };
  if (busyCarsCount.count > 0) {
    console.log(`Updating ${busyCarsCount.count} cars from BUSY to AVAILABLE status...`);
    db.prepare('UPDATE cars SET status = ? WHERE status = ?').run('AVAILABLE', 'BUSY');
    console.log('Cars status updated successfully');
  }
} catch (error) {
  console.error('Error updating cars status:', error);
}

// Создание таблицы пользователей
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    login TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    email TEXT UNIQUE,
    firstName TEXT,
    lastName TEXT,
    phone TEXT,
    role TEXT DEFAULT 'USER',
    status TEXT DEFAULT 'ACTIVE'
  )
`);

// Создание таблицы автомобилей
db.exec(`
  CREATE TABLE IF NOT EXISTS cars (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    licensePlate TEXT UNIQUE NOT NULL,
    pricePerDay REAL NOT NULL,
    status TEXT DEFAULT 'AVAILABLE'
  )
`);

// Создание таблицы бронирований с внешними ключами
db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    carId INTEGER NOT NULL,
    startDate TEXT NOT NULL,
    endDate TEXT NOT NULL,
    totalPrice REAL NOT NULL,
    status TEXT DEFAULT 'PENDING',
    review TEXT,
    rating INTEGER,
    FOREIGN KEY (userId) REFERENCES users (id),
    FOREIGN KEY (carId) REFERENCES cars (id)
  )
`);

// Создание администратора по умолчанию, если его нет
const adminExists = db.prepare('SELECT id FROM users WHERE login = ?').get('admin');

if (!adminExists) {
  // Создание администратора с зашифрованным паролем
  const adminPassword = 'admin123';
  const hash = bcrypt.hashSync(adminPassword, 10);

  db.prepare(`
    INSERT INTO users (login, password, email, firstName, lastName, role, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run('admin', hash, 'admin@example.com', 'Admin', 'User', 'ADMIN', 'ACTIVE');

  console.log('Admin user created successfully');
}

// Добавление тестовых автомобилей для демонстрации
const carsCount = db.prepare('SELECT COUNT(*) as count FROM cars').get() as { count: number };
if (carsCount.count === 0) {
  console.log('Adding sample cars...');
  
  const sampleCars = [
    { brand: 'Toyota', model: 'Camry', year: 2023, licensePlate: 'А123БВ', pricePerDay: 2500 },
    { brand: 'BMW', model: 'X5', year: 2024, licensePlate: 'В456ГД', pricePerDay: 4500 },
    { brand: 'Mercedes', model: 'C-Class', year: 2023, licensePlate: 'Г789ЕЖ', pricePerDay: 3500 }
  ];

  for (const car of sampleCars) {
    db.prepare(`
      INSERT INTO cars (brand, model, year, licensePlate, pricePerDay, status)
      VALUES (?, ?, ?, ?, ?, 'AVAILABLE')
    `).run(car.brand, car.model, car.year, car.licensePlate, car.pricePerDay);
  }
  
  console.log('Sample cars added successfully');
}

// Экспорт функции для получения экземпляра базы данных
export const getDb = () => db; 