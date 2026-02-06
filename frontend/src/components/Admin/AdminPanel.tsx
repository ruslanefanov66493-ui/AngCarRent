import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Paper,
  Tabs,
  Tab,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  MenuItem,
} from '@mui/material';
import { api } from '../../services/api';
import { Car, Booking, User } from '../../types/car';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel = (props: TabPanelProps) => {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
};

const AdminPanel: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [cars, setCars] = useState<Car[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [isCarDialogOpen, setIsCarDialogOpen] = useState(false);
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [carsRes, bookingsRes, usersRes, reviewsRes] = await Promise.all([
        api.get('/admin/cars'),
        api.get('/admin/bookings'),
        api.get('/admin/users'),
        api.get('/admin/reviews'),
      ]);
      setCars(carsRes.data);
      setBookings(bookingsRes.data);
      setUsers(usersRes.data);
      setReviews(reviewsRes.data);
    } catch (error: any) {
      setError('Ошибка при загрузке данных');
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleCarEdit = (car: Car) => {
    setSelectedCar(car);
    setIsCarDialogOpen(true);
  };

  const handleCarSave = async () => {
    if (!selectedCar) return;

    try {
      if (selectedCar.id) {
        await api.put(`/admin/cars/${selectedCar.id}`, selectedCar);
      } else {
        await api.post('/admin/cars', selectedCar);
      }
      fetchData();
      setIsCarDialogOpen(false);
      setSelectedCar(null);
    } catch (error: any) {
      setError('Ошибка при сохранении автомобиля');
    }
  };

  const handleBookingStatusChange = async (bookingId: number, status: string) => {
    try {
      await api.put(`/admin/bookings/${bookingId}/status`, { status });
      fetchData();
    } catch (error: any) {
      setError('Ошибка при изменении статуса бронирования');
    }
  };

  const handleUserDelete = async (userId: number) => {
    try {
      await api.delete(`/admin/users/${userId}`);
      fetchData();
    } catch (error: any) {
      setError('Ошибка при удалении пользователя');
    }
  };

  const getStatusText = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'В ожидании';
      case 'confirmed':
        return 'Подтверждено';
      case 'completed':
        return 'Завершено';
      case 'cancelled':
        return 'Отменено';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'warning';
      case 'confirmed':
        return 'info';
      case 'completed':
        return 'success';
      case 'cancelled':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Панель администратора
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Paper>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="Автомобили" />
            <Tab label="Бронирования" />
            <Tab label="Пользователи" />
            <Tab label="Отзывы" />
          </Tabs>

          <TabPanel value={tabValue} index={0}>
            <Button
              variant="contained"
              color="primary"
              onClick={() => {
                setSelectedCar({
                  id: 0,
                  brand: '',
                  model: '',
                  year: new Date().getFullYear(),
                  color: '',
                  licensePlate: '',
                  pricePerDay: 0,
                  available: true,
                  category: 'economy',
                });
                setIsCarDialogOpen(true);
              }}
              sx={{ mb: 2 }}
            >
              Добавить автомобиль
            </Button>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Марка</TableCell>
                    <TableCell>Модель</TableCell>
                    <TableCell>Год</TableCell>
                    <TableCell>Номер</TableCell>
                    <TableCell>Цена/день</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell>Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {cars.map((car) => (
                    <TableRow key={car.id}>
                      <TableCell>{car.brand}</TableCell>
                      <TableCell>{car.model}</TableCell>
                      <TableCell>{car.year}</TableCell>
                      <TableCell>{car.licensePlate}</TableCell>
                      <TableCell>{car.pricePerDay} ₽</TableCell>
                      <TableCell>
                        <Chip
                          label={car.available ? 'Доступен' : 'Занят'}
                          color={car.available ? 'success' : 'error'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          onClick={() => handleCarEdit(car)}
                        >
                          Редактировать
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Автомобиль</TableCell>
                    <TableCell>Клиент</TableCell>
                    <TableCell>Даты</TableCell>
                    <TableCell>Сумма</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell>Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {bookings.map((booking) => (
                    <TableRow key={booking.id}>
                      <TableCell>
                        {booking.car.brand} {booking.car.model}
                      </TableCell>
                      <TableCell>{booking.userId}</TableCell>
                      <TableCell>
                        {new Date(booking.startDate).toLocaleDateString()} -{' '}
                        {new Date(booking.endDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{booking.totalPrice} ₽</TableCell>
                      <TableCell>
                        <Chip
                          label={getStatusText(booking.status)}
                          color={getStatusColor(booking.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          onClick={() =>
                            handleBookingStatusChange(booking.id, 'confirmed')
                          }
                          disabled={booking.status.toLowerCase() !== 'pending'}
                        >
                          Подтвердить
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Имя</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Телефон</TableCell>
                    <TableCell>Роль</TableCell>
                    <TableCell>Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        {user.firstName} {user.lastName}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.phone}</TableCell>
                      <TableCell>{user.role}</TableCell>
                      <TableCell>
                        {user.role !== 'admin' && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => handleUserDelete(user.id)}
                          >
                            Удалить
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </TabPanel>

          <TabPanel value={tabValue} index={3}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Автомобиль</TableCell>
                    <TableCell>Пользователь</TableCell>
                    <TableCell>Отзыв</TableCell>
                    <TableCell>Дата</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {reviews.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell>
                        {review.car ? `${review.car.brand} ${review.car.model}` : 'Неизвестно'}
                      </TableCell>
                      <TableCell>
                        {review.user ? `${review.user.firstName || ''} ${review.user.lastName || ''}`.trim() || review.user.login : 'Неизвестно'}
                      </TableCell>
                      <TableCell sx={{ maxWidth: 400 }}>
                        <Typography variant="body2">
                          {review.review || 'Без комментария'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {new Date(review.endDate).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </TabPanel>
        </Paper>
      </Box>

      <Dialog open={isCarDialogOpen} onClose={() => setIsCarDialogOpen(false)}>
        <DialogTitle>
          {selectedCar?.id ? 'Редактировать автомобиль' : 'Добавить автомобиль'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Марка"
                  value={selectedCar?.brand || ''}
                  onChange={(e) =>
                    setSelectedCar(prev =>
                      prev ? { ...prev, brand: e.target.value } : null
                    )
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Модель"
                  value={selectedCar?.model || ''}
                  onChange={(e) =>
                    setSelectedCar(prev =>
                      prev ? { ...prev, model: e.target.value } : null
                    )
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Год"
                  type="number"
                  value={selectedCar?.year || ''}
                  onChange={(e) =>
                    setSelectedCar(prev =>
                      prev ? { ...prev, year: Number(e.target.value) } : null
                    )
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Цвет"
                  value={selectedCar?.color || ''}
                  onChange={(e) =>
                    setSelectedCar(prev =>
                      prev ? { ...prev, color: e.target.value } : null
                    )
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Номер"
                  value={selectedCar?.licensePlate || ''}
                  onChange={(e) =>
                    setSelectedCar(prev =>
                      prev ? { ...prev, licensePlate: e.target.value } : null
                    )
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Цена в день"
                  type="number"
                  value={selectedCar?.pricePerDay || ''}
                  onChange={(e) =>
                    setSelectedCar(prev =>
                      prev ? { ...prev, pricePerDay: Number(e.target.value) } : null
                    )
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Категория"
                  value={selectedCar?.category || 'economy'}
                  onChange={(e) =>
                    setSelectedCar(prev =>
                      prev ? { ...prev, category: e.target.value as 'economy' | 'standard' | 'luxury' } : null
                    )
                  }
                >
                  <MenuItem value="economy">Эконом</MenuItem>
                  <MenuItem value="standard">Стандарт</MenuItem>
                  <MenuItem value="luxury">Люкс</MenuItem>
                </TextField>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsCarDialogOpen(false)}>Отмена</Button>
          <Button onClick={handleCarSave} variant="contained">
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminPanel; 