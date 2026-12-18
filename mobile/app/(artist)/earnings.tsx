import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
  SectionTitle,
  formatLKR,
} from '../../components/UI';
import { Colors, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';

interface CompletedItem {
  _id: string;
  bookingCode: string;
  bookingDate: string;
  totalAmount: number;
  customerName: string;
  serviceId?: { name: string };
}

export default function ArtistEarningsScreen() {
  const [stats, setStats] = useState<{
    totalCompletedBookings: number;
    totalEarnings: number;
    ratingAverage: number;
    reviewCount: number;
  } | null>(null);
  const [completed, setCompleted] = useState<CompletedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEarnings = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/artists/me/profile');
      setStats(res.data.data.stats);
      setCompleted(res.data.data.completedBookings || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEarnings();
  }, [loadEarnings]);

  return (
    <Screen>
      <Header title="Earnings Dashboard" subtitle="Completed services & revenue" showBack />
      <ErrorBanner message={error} onRetry={loadEarnings} />

      {loading ? (
        <LoadingState message="Calculating earnings..." />
      ) : stats ? (
        <>
          <Card style={styles.summaryCard}>
            <Text style={styles.label}>Total Earnings</Text>
            <Text style={styles.bigAmount}>{formatLKR(stats.totalEarnings)}</Text>
            <Text style={styles.meta}>
              {stats.totalCompletedBookings} completed appointments · ★{' '}
              {stats.ratingAverage.toFixed(1)} ({stats.reviewCount} reviews)
            </Text>
          </Card>

          <SectionTitle title="Completed Services" />
          {completed.length === 0 ? (
            <EmptyState
              title="No completed services yet"
              subtitle="Completed appointments will appear in your earnings ledger."
            />
          ) : (
            completed.map((item) => (
              <Card key={item._id}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.title}>{item.serviceId?.name || 'Beauty Service'}</Text>
                    <Text style={styles.meta}>
                      {item.bookingCode} · {item.customerName} · {item.bookingDate}
                    </Text>
                  </View>
                  <Text style={styles.amount}>{formatLKR(item.totalAmount)}</Text>
                </View>
              </Card>
            ))
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summaryCard: { backgroundColor: Colors.secondary, borderColor: Colors.accent, alignItems: 'center', paddingVertical: 24 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.textMuted },
  bigAmount: { fontFamily: Typography.serif, fontSize: 30, fontWeight: '700', color: Colors.primaryDark, marginTop: 4 },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: Typography.serif, fontSize: 15, fontWeight: '700', color: Colors.text },
  amount: { fontSize: 15, fontWeight: '700', color: Colors.success },
});
