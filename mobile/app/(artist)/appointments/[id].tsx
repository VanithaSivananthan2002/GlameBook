import { useLocalSearchParams } from 'expo-router';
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

export default function ArtistAppointmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [booking, setBooking] = useState<ServiceBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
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

  const updateStatus = async (status: 'Confirmed' | 'In Progress' | 'Completed') => {
    setUpdating(true);
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      Alert.alert('Updated', `Appointment marked as ${status}.`);
      loadBooking();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Screen>
      <Header title="Appointment Details" showBack />
      <ErrorBanner message={error} onRetry={loadBooking} />

      {loading ? (
        <LoadingState message="Loading appointment..." />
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
            <Text style={styles.meta}>Client: {booking.customerName}</Text>
            <Text style={styles.meta}>Phone: {booking.customerPhone}</Text>
            <Text style={styles.meta}>
              Date: {booking.bookingDate} · {booking.startTime} - {booking.endTime}
            </Text>
            <Text style={styles.meta}>
              Location: {booking.locationType === 'home_visit' ? 'Home Visit' : 'Studio'}
            </Text>
            <Text style={styles.meta}>Address: {booking.serviceAddress}</Text>
            {booking.notes ? <Text style={styles.meta}>Notes: {booking.notes}</Text> : null}
            <Text style={styles.price}>{formatLKR(booking.totalAmount)}</Text>
          </Card>

          {['Accepted', 'Confirmed'].includes(booking.status) ? (
            <Button
              title="Start Service (Mark In Progress)"
              onPress={() => updateStatus('In Progress')}
              loading={updating}
              style={{ marginBottom: 10 }}
            />
          ) : null}

          {['Accepted', 'Confirmed', 'In Progress'].includes(booking.status) ? (
            <Button
              title="Mark Service Completed"
              variant="gold"
              onPress={() => updateStatus('Completed')}
              loading={updating}
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  title: { fontFamily: Typography.serif, fontSize: 19, fontWeight: '700', color: Colors.text, marginTop: 8, marginBottom: 4 },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  price: { fontSize: 17, fontWeight: '700', color: Colors.primaryDark, marginTop: 10 },
});
