export interface Car {
  id: number;
  brand: string;
  model: string;
  year: number;
  color: string;
  licensePlate: string;
  pricePerDay: number;
  available: boolean;
  imageUrl?: string;
  description?: string;
  category: 'economy' | 'standard' | 'luxury';
}

export interface Booking {
  id: number;
  carId: number;
  car: Car;
  userId: number;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt: string;
} 