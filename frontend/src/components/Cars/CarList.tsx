import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Typography,
  Button,
  Container,
  Box,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale';
import { api } from '../../services/api';
import { Car } from '../../types/car';

const CarList: React.FC = () => {
  const navigate = useNavigate();
  const [cars, setCars] = useState<Car[]>([]);
  const [error, setError] = useState('');
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [bookingDates, setBookingDates] = useState({
    startDate: null as Date | null,
    endDate: null as Date | null,
  });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    fetchCars();
  }, []);

  const fetchCars = async () => {
    try {
      const response = await api.get('/cars');
      setCars(response.data);
    } catch (error: any) {
      setError('Ошибка при загрузке автомобилей');
    }
  };

  const handleBookClick = (car: Car) => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    setSelectedCar(car);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedCar(null);
    setBookingDates({
      startDate: null,
      endDate: null,
    });
  };

  const handleBookingSubmit = async () => {
    if (!selectedCar || !bookingDates.startDate || !bookingDates.endDate) {
      return;
    }

    try {
      await api.post('/bookings', {
        carId: selectedCar.id,
        startDate: bookingDates.startDate,
        endDate: bookingDates.endDate,
      });
      handleCloseDialog();
      navigate('/bookings');
    } catch (error: any) {
      setError(error.response?.data?.message || 'Ошибка при создании бронирования');
    }
  };

  const calculateTotalPrice = () => {
    if (!selectedCar || !bookingDates.startDate || !bookingDates.endDate) {
      return 0;
    }

    const days = Math.ceil(
      (bookingDates.endDate.getTime() - bookingDates.startDate.getTime()) /
        (1000 * 60 * 60 * 24)
    );
    return days * selectedCar.pricePerDay;
  };

  const handleCarClick = (car: Car) => {
    navigate(`/cars/${car.id}`);
  };

  const filteredCars = cars.filter((car) => {
    const matchesCategory = selectedCategory === 'all' || car.category === selectedCategory;
    return matchesCategory;
  });

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Доступные автомобили
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ mb: 3 }}>
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel>Категория</InputLabel>
            <Select
              value={selectedCategory}
              label="Категория"
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <MenuItem value="all">Все категории</MenuItem>
              <MenuItem value="economy">Эконом</MenuItem>
              <MenuItem value="standard">Стандарт</MenuItem>
              <MenuItem value="luxury">Люкс</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <Grid container spacing={3}>
          {filteredCars.map((car) => (
            <Grid item xs={12} sm={6} md={4} key={car.id} component="div">
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                  '&:hover': {
                    boxShadow: 6,
                  },
                }}
              >
                <CardContent sx={{ flexGrow: 1 }} onClick={() => handleCarClick(car)}>
                  <Typography gutterBottom variant="h5" component="div">
                    {car.brand} {car.model}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Год: {car.year}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Цвет: {car.color}
                  </Typography>
                  <Typography variant="h6" color="primary">
                    {car.pricePerDay} ₽/день
                  </Typography>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    color="primary"
                    variant="contained"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBookClick(car);
                    }}
                    disabled={!car.available}
                    fullWidth
                  >
                    {car.available ? 'Забронировать' : 'Недоступно'}
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      <Dialog open={isDialogOpen} onClose={handleCloseDialog}>
        <DialogTitle>Бронирование автомобиля</DialogTitle>
        <DialogContent>
          {selectedCar && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom>
                {selectedCar.brand} {selectedCar.model}
              </Typography>
              <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
                <Box sx={{ mt: 2, mb: 2 }}>
                  <DatePicker
                    label="Дата начала"
                    value={bookingDates.startDate}
                    onChange={(newValue) =>
                      setBookingDates((prev) => ({ ...prev, startDate: newValue }))
                    }
                    minDate={new Date()}
                  />
                </Box>
                <Box sx={{ mt: 2, mb: 2 }}>
                  <DatePicker
                    label="Дата окончания"
                    value={bookingDates.endDate}
                    onChange={(newValue) =>
                      setBookingDates((prev) => ({ ...prev, endDate: newValue }))
                    }
                    minDate={bookingDates.startDate || new Date()}
                  />
                </Box>
              </LocalizationProvider>
              {bookingDates.startDate && bookingDates.endDate && (
                <Typography variant="h6" color="primary" sx={{ mt: 2 }}>
                  Итого: {calculateTotalPrice()} ₽
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Отмена</Button>
          <Button
            onClick={handleBookingSubmit}
            variant="contained"
            disabled={!bookingDates.startDate || !bookingDates.endDate}
          >
            Забронировать
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CarList; 