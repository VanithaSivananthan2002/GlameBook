import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
  formatLKR,
  getStatusTone,
} from '../../components/UI';
import { Colors, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { ServiceBooking } from '../../types';

export default function AdminBookingManagementScreen() {
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/bookings');
      setBookings(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const cancelBooking = async (id: string) => {
    try {
      await api.post(`/bookings/${id}/cancel`, { reason: 'Cancelled by Admin' });
      loadBookings();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Screen>
      <Header title="Booking Management" showBack />
      <ErrorBanner message={error} onRetry={loadBookings} />

      {loading ? (
        <LoadingState message="Loading all bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState title="No bookings yet" />
      ) : (
        bookings.map((b) => (
          <Card key={b._id}>
            <View style={styles.rowBetween}>
              <Text style={styles.code}>{b.bookingCode}</Text>
              <Badge label={b.status} tone={getStatusTone(b.status)} />
            </View>
            <Text style={styles.title}>
              {typeof b.serviceId === 'object' ? b.serviceId.name : 'Service'}
            </Text>
            <Text style={styles.meta}>
              Customer: {b.customerName} · {b.bookingDate} {b.startTime}
            </Text>
            <Text style={styles.meta}>
              Artist: {typeof b.artistId === 'object' && b.artistId ? b.artistId.displayName : 'Unassigned'}
            </Text>
            <Text style={styles.price}>{formatLKR(b.totalAmount)}</Text>
            {!['Completed', 'Cancelled', 'Rejected'].includes(b.status) ? (
              <Button
                title="Cancel Booking"
                variant="danger"
                onPress={() => cancelBooking(b._id)}
                style={{ marginTop: 10, paddingVertical: 8 }}
              />
            ) : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  title: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 4 },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  price: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark, marginTop: 6 },
});
