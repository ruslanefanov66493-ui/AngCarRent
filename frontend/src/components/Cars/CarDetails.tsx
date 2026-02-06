import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Grid,
  Button,
  Box,
  Alert,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import {
  DirectionsCar,
  Speed,
  LocalGasStation,
  AcUnit,
  Bluetooth,
  Usb,
  EventSeat,
  Navigation,
} from '@mui/icons-material';
import { api } from '../../services/api';
import { Car } from '../../types/car';

const CarDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [car, setCar] = useState<Car | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCarDetails();
  }, [id]);

  const fetchCarDetails = async () => {
    try {
      const response = await api.get(`/cars/${id}`);
      setCar(response.data);
    } catch (error: any) {
      setError('Ошибка при загрузке информации об автомобиле');
    }
  };

  const handleBookClick = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    navigate(`/cars/${id}/book`);
  };

  if (!car) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ mt: 4 }}>
          {error ? (
            <Alert severity="error">{error}</Alert>
          ) : (
            <Typography>Загрузка...</Typography>
          )}
        </Box>
      </Container>
    );
  }

  const features = [
    { icon: <Speed />, text: 'Круиз-контроль' },
    { icon: <LocalGasStation />, text: 'Экономичный расход топлива' },
    { icon: <AcUnit />, text: 'Климат-контроль' },
    { icon: <Bluetooth />, text: 'Bluetooth' },
    { icon: <Usb />, text: 'USB-порты' },
    { icon: <EventSeat />, text: 'Кожаный салон' },
    { icon: <Navigation />, text: 'Навигационная система' },
  ];

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Paper sx={{ p: 3 }}>
          <Grid container spacing={4}>
            <Grid item xs={12}>
              <Typography variant="h4" gutterBottom>
                {car.brand} {car.model}
              </Typography>
              <Chip
                icon={<DirectionsCar />}
                label={car.category.toUpperCase()}
                color="primary"
                sx={{ mb: 2 }}
              />
              <Typography variant="h5" color="primary" gutterBottom>
                {car.pricePerDay} ₽/день
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="subtitle1">Год выпуска</Typography>
                  <Typography variant="body1">{car.year}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle1">Цвет</Typography>
                  <Typography variant="body1">{car.color}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle1">Номер</Typography>
                  <Typography variant="body1">{car.licensePlate}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle1">Статус</Typography>
                  <Chip
                    label={car.available ? 'Доступен' : 'Занят'}
                    color={car.available ? 'success' : 'error'}
                    size="small"
                  />
                </Grid>
              </Grid>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                size="large"
                onClick={handleBookClick}
                disabled={!car.available}
                sx={{ mt: 3 }}
              >
                {car.available ? 'Забронировать' : 'Недоступен'}
              </Button>
            </Grid>
          </Grid>

          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>
              Описание
            </Typography>
            <Typography variant="body1" paragraph>
              {car.description ||
                'Комфортный автомобиль в отличном состоянии. Идеально подходит как для коротких поездок по городу, так и для длительных путешествий.'}
            </Typography>
          </Box>

          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>
              Особенности и комплектация
            </Typography>
            <List>
              <Grid container spacing={2}>
                {features.map((feature, index) => (
                  <Grid item xs={12} sm={6} md={4} key={index}>
                    <ListItem>
                      {feature.icon}
                      <ListItemText primary={feature.text} sx={{ ml: 2 }} />
                    </ListItem>
                  </Grid>
                ))}
              </Grid>
            </List>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default CarDetails; 