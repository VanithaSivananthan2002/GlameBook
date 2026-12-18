import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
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
import { SareeRental } from '../../../types';

export default function MyRentalsScreen() {
  const router = useRouter();
  const [rentals, setRentals] = useState<SareeRental[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadRentals = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/rentals/my');
      setRentals(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRentals();
  }, [loadRentals]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadRentals();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        <Header
          title="My Saree Rentals"
          subtitle="Rental reservations, returns & security deposits"
          showBack
        />
        <ErrorBanner message={error} onRetry={loadRentals} />

        {loading ? (
          <LoadingState message="Loading your saree rentals..." />
        ) : rentals.length === 0 ? (
          <EmptyState
            icon="ribbon-outline"
            title="No saree rentals yet"
            subtitle="Reserve Bridal, Kanchipuram, Silk, or Reception sarees for your event."
            actionLabel="Browse Sarees"
            onAction={() => router.push('/(customer)/sarees')}
          />
        ) : (
          rentals.map((r) => {
            const sareeName = typeof r.sareeId === 'object' ? r.sareeId.name : 'Saree Rental';
            return (
              <Card
                key={r._id}
                onPress={() => router.push(`/(customer)/rentals/${r._id}`)}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.code}>{r.rentalCode}</Text>
                  <Badge label={r.status} tone={getStatusTone(r.status)} />
                </View>
                <Text style={styles.title}>{sareeName}</Text>
                <Text style={styles.meta}>
                  {r.startDate} to {r.returnDate} ({r.durationDays} days)
                </Text>
                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <Text style={styles.price}>{formatLKR(r.totalPayable)}</Text>
                  <Badge
                    label={`Deposit: ${r.depositStatus}`}
                    tone={getStatusTone(r.depositStatus)}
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
