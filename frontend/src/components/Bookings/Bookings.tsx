import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Alert,
  Box,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import { api } from '../../services/api';

interface Booking {
  id: number;
  carId: number;
  car: {
    brand: string;
    model: string;
    licensePlate: string;
  };
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
}

const Bookings: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState('');
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [reviewText, setReviewText] = useState('');

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await api.get('/bookings');
      setBookings(response.data);
    } catch (error: any) {
      setError('Ошибка при загрузке бронирований');
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    try {
      await api.put(`/bookings/${bookingId}/cancel`);
      fetchBookings();
    } catch (error: any) {
      setError('Ошибка при отмене бронирования');
    }
  };

  const handleCompleteBooking = async (bookingId: number) => {
    setSelectedBookingId(bookingId);
    setReviewText('');
    setIsReviewDialogOpen(true);
  };

  const handleSubmitReview = async () => {
    if (!selectedBookingId) return;

    try {
      await api.put(`/bookings/${selectedBookingId}/complete`, {
        review: reviewText,
      });
      setIsReviewDialogOpen(false);
      setSelectedBookingId(null);
      setReviewText('');
      fetchBookings();
    } catch (error: any) {
      setError('Ошибка при завершении бронирования');
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Ожидает подтверждения';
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
    switch (status) {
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Мои бронирования
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Alert severity="info" sx={{ mb: 2 }}>
          Бронирования требуют подтверждения администратора. После подтверждения вы сможете завершить аренду и оставить отзыв.
        </Alert>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Автомобиль</TableCell>
                <TableCell>Номер</TableCell>
                <TableCell>Дата начала</TableCell>
                <TableCell>Дата окончания</TableCell>
                <TableCell>Стоимость</TableCell>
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
                  <TableCell>{booking.car.licensePlate}</TableCell>
                  <TableCell>{formatDate(booking.startDate)}</TableCell>
                  <TableCell>{formatDate(booking.endDate)}</TableCell>
                  <TableCell>{booking.totalPrice} ₽</TableCell>
                  <TableCell>
                    <Chip
                      label={getStatusText(booking.status)}
                      color={getStatusColor(booking.status)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {booking.status === 'pending' && (
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => handleCancelBooking(booking.id)}
                        >
                          Отменить
                        </Button>
                      </Box>
                    )}
                    {booking.status === 'confirmed' && (
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => handleCancelBooking(booking.id)}
                        >
                          Отменить
                        </Button>
                        <Button
                          variant="outlined"
                          color="success"
                          size="small"
                          onClick={() => handleCompleteBooking(booking.id)}
                        >
                          Завершить
                        </Button>
                      </Box>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={isReviewDialogOpen} onClose={() => setIsReviewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Оставить отзыв</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField
              autoFocus
              margin="dense"
              label="Отзыв"
              fullWidth
              multiline
              rows={4}
              variant="outlined"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Поделитесь своими впечатлениями об аренде..."
              sx={{ mt: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsReviewDialogOpen(false)}>Отмена</Button>
          <Button onClick={handleSubmitReview} variant="contained" color="primary">
            Завершить аренду
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Bookings; 