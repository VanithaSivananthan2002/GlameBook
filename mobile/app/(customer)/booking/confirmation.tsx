import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { Colors, Spacing, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { ServiceBooking } from '../../../types';

export default function BookingConfirmationScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<ServiceBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then((res) => setBooking(res.data.data))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [bookingId]);

  return (
    <Screen>
      <Header title="Booking Summary" showBack />
      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState message="Fetching booking confirmation..." />
      ) : booking ? (
        <>
          <View style={styles.hero}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={34} color={Colors.success} />
            </View>
            <Text style={styles.title}>Request Submitted!</Text>
            <Text style={styles.subtitle}>
              Matching available beauty artists have been notified.
            </Text>
          </View>

          <Card>
            <View style={styles.row}>
              <Text style={styles.label}>Booking Code</Text>
              <Text style={styles.valBold}>{booking.bookingCode}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Status</Text>
              <Badge label={booking.status} tone={getStatusTone(booking.status)} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Service</Text>
              <Text style={styles.val}>
                {typeof booking.serviceId === 'object' ? booking.serviceId.name : 'Service'}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Date & Time</Text>
              <Text style={styles.val}>
                {booking.bookingDate} · {booking.startTime} - {booking.endTime}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Location</Text>
              <Text style={styles.val}>
                {booking.locationType === 'home_visit' ? 'Home Visit' : 'Artist Studio'}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Total Amount</Text>
              <Text style={styles.valBold}>{formatLKR(booking.totalAmount)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Suggested Advance (30%)</Text>
              <Text style={styles.val}>{formatLKR(booking.advanceAmount)}</Text>
            </View>
          </Card>

          <Button
            title="Proceed to Payment"
            icon="card-outline"
            onPress={() => router.push(`/payment/booking/${booking._id}`)}
            style={{ marginBottom: 12 }}
          />
          <Button
            title="View My Bookings"
            variant="outline"
            onPress={() => router.replace('/(customer)/bookings')}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginVertical: Spacing.md },
  checkCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontFamily: Typography.serif, fontSize: 22, fontWeight: '700', color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textMuted, marginTop: 4, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  label: { fontSize: 13, color: Colors.textMuted },
  val: { fontSize: 13, fontWeight: '600', color: Colors.text },
  valBold: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark },
});
