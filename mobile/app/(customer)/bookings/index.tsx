import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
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
} from '../../../components/UI';
import { Colors, Spacing, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { ServiceBooking } from '../../../types';

export default function MyBookingsScreen() {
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
          title="My Bookings"
          subtitle="Track service appointments & payments"
          rightSlot={
            <Button
              title="Rentals"
              variant="secondary"
              onPress={() => router.push('/(customer)/rentals')}
              style={{ paddingVertical: 8, paddingHorizontal: 14 }}
            />
          }
        />
        <ErrorBanner message={error} onRetry={loadBookings} />

        {loading ? (
          <LoadingState message="Loading your bookings..." />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="No service bookings yet"
            subtitle="Explore our beauty services and book an appointment."
            actionLabel="Browse Services"
            onAction={() => router.push('/(customer)/services')}
          />
        ) : (
          bookings.map((b) => {
            const svcName = typeof b.serviceId === 'object' ? b.serviceId.name : 'Beauty Service';
            const artistName =
              typeof b.artistId === 'object' && b.artistId ? b.artistId.displayName : 'Pending Artist Match';
            return (
              <Card
                key={b._id}
                onPress={() => router.push(`/(customer)/bookings/${b._id}`)}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.code}>{b.bookingCode}</Text>
                  <Badge label={b.status} tone={getStatusTone(b.status)} />
                </View>
                <Text style={styles.title}>{svcName}</Text>
                <Text style={styles.meta}>Artist: {artistName}</Text>
                <Text style={styles.meta}>
                  {b.bookingDate} · {b.startTime} - {b.endTime} ·{' '}
                  {b.locationType === 'home_visit' ? 'Home Visit' : 'Studio'}
                </Text>
                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <Text style={styles.price}>{formatLKR(b.totalAmount)}</Text>
                  <Badge
                    label={b.paymentStatus.replace('_', ' ')}
                    tone={b.paymentStatus === 'paid' ? 'success' : 'gold'}
                  />
                </View>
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
  title: {
    fontFamily: Typography.serif,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 6,
  },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 3 },
  price: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark },
});
