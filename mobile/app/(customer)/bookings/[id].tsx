import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
  formatLKR,
  getStatusTone,
} from '../../../components/UI';
import { Colors, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { ServiceBooking } from '../../../types';

export default function BookingDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<ServiceBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBooking = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/bookings/${id}`);
      setBooking(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleCancel = () => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking? Cancellations within 24 hours may forfeit advance payments.',
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Confirm Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.post(`/bookings/${id}/cancel`, { reason: 'Cancelled by customer' });
              loadBooking();
            } catch (err) {
              setError(extractErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  return (
    <Screen>
      <Header title="Booking Details" showBack />
      <ErrorBanner message={error} onRetry={loadBooking} />

      {loading ? (
        <LoadingState message="Loading booking..." />
      ) : booking ? (
        <>
          <Card>
            <View style={styles.row}>
              <Text style={styles.code}>{booking.bookingCode}</Text>
              <Badge label={booking.status} tone={getStatusTone(booking.status)} />
            </View>
            <Text style={styles.title}>
              {typeof booking.serviceId === 'object' ? booking.serviceId.name : 'Beauty Service'}
            </Text>
            <Text style={styles.meta}>
              Date: {booking.bookingDate} · {booking.startTime} - {booking.endTime}
            </Text>
            <Text style={styles.meta}>
              Location: {booking.locationType === 'home_visit' ? 'Home Visit' : 'Artist Studio'}
            </Text>
            <Text style={styles.meta}>Address: {booking.serviceAddress}</Text>
            <Text style={styles.meta}>
              Artist:{' '}
              {typeof booking.artistId === 'object' && booking.artistId
                ? booking.artistId.displayName
                : 'Awaiting artist acceptance'}
            </Text>
            {booking.notes ? <Text style={styles.meta}>Notes: {booking.notes}</Text> : null}
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Payment Status</Text>
            <View style={styles.row}>
              <Text style={styles.meta}>Total Amount</Text>
              <Text style={styles.val}>{formatLKR(booking.totalAmount)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.meta}>Paid Amount</Text>
              <Text style={[styles.val, { color: Colors.success }]}>
                {formatLKR(booking.paidAmount)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.meta}>Remaining Balance</Text>
              <Text style={styles.valPrimary}>
                {formatLKR(Math.max(0, booking.totalAmount - booking.paidAmount))}
              </Text>
            </View>
          </Card>

          {booking.paidAmount < booking.totalAmount &&
          !['Cancelled', 'Rejected'].includes(booking.status) ? (
            <Button
              title="Make Payment"
              icon="card-outline"
              onPress={() => router.push(`/payment/booking/${booking._id}`)}
              style={{ marginBottom: 10 }}
            />
          ) : null}

          {booking.status === 'Completed' && typeof booking.artistId === 'object' && booking.artistId ? (
            <Button
              title="Rate & Review Artist"
              variant="gold"
              icon="star-outline"
              onPress={() =>
                router.push({
                  pathname: '/reviews/create',
                  params: {
                    artistId: (booking.artistId as { _id: string; displayName: string })._id,
                    bookingId: booking._id,
                    targetName: (booking.artistId as { displayName: string }).displayName,
                  },
                })
              }
              style={{ marginBottom: 10 }}
            />
          ) : null}

          {!['Completed', 'Cancelled', 'Rejected'].includes(booking.status) ? (
            <Button title="Cancel Booking" variant="danger" onPress={handleCancel} />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  code: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  title: { fontFamily: Typography.serif, fontSize: 19, fontWeight: '700', color: Colors.text, marginBottom: 6 },
  sectionTitle: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  val: { fontSize: 14, fontWeight: '700', color: Colors.text },
  valPrimary: { fontSize: 16, fontWeight: '700', color: Colors.primaryDark },
});
