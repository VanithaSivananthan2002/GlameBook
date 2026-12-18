import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
  formatLKR,
  getStatusTone,
} from '../../components/UI';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { ServiceBooking } from '../../types';

export default function ArtistBookingRequestsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/bookings/my');
      setBookings(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleRespond = async (bookingId: string, action: 'accept' | 'reject') => {
    try {
      await api.post(`/bookings/${bookingId}/respond`, { action });
      Alert.alert(
        action === 'accept' ? 'Accepted' : 'Declined',
        action === 'accept'
          ? 'You accepted this booking request. Customer has been notified!'
          : 'Booking request declined.'
      );
      loadBookings();
    } catch (err) {
      Alert.alert('Cannot Process', extractErrorMessage(err));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadBookings();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        <Header
          title="Booking Requests"
          subtitle="Respond to matching requests & view appointments"
        />
        <ErrorBanner message={error} onRetry={loadBookings} />

        {loading ? (
          <LoadingState message="Loading booking requests..." />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="No booking requests yet"
            subtitle="Ensure your profile is approved and services are configured."
          />
        ) : (
          bookings.map((b) => {
            const svcName = typeof b.serviceId === 'object' ? b.serviceId.name : 'Beauty Service';
            return (
              <Card
                key={b._id}
                onPress={() => router.push(`/(artist)/appointments/${b._id}`)}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.code}>{b.bookingCode}</Text>
                  <Badge label={b.status} tone={getStatusTone(b.status)} />
                </View>
                <Text style={styles.title}>{svcName}</Text>
                <Text style={styles.meta}>Client: {b.customerName} ({b.customerPhone})</Text>
                <Text style={styles.meta}>
                  {b.bookingDate} · {b.startTime} - {b.endTime} ·{' '}
                  {b.locationType === 'home_visit' ? 'Home Visit' : 'Studio'}
                </Text>
                <Text style={styles.meta}>Address: {b.serviceAddress}</Text>
                <Text style={styles.price}>{formatLKR(b.totalAmount)}</Text>

                {b.status === 'Pending' ? (
                  <View style={styles.btnRow}>
                    <Button
                      title="Accept"
                      onPress={() => handleRespond(b._id, 'accept')}
                      style={{ flex: 1, marginRight: 8, paddingVertical: 10 }}
                    />
                    <Button
                      title="Reject"
                      variant="outline"
                      onPress={() => handleRespond(b._id, 'reject')}
                      style={{ flex: 1, paddingVertical: 10 }}
                    />
                  </View>
                ) : null}
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  title: { fontFamily: Typography.serif, fontSize: 17, fontWeight: '700', color: Colors.text, marginTop: 6 },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 3 },
  price: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark, marginTop: 8 },
  btnRow: { flexDirection: 'row', marginTop: 12 },
});
