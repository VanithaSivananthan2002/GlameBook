import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Header,
  LoadingState,
  SectionTitle,
  formatLKR,
} from '../../components/UI';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { ReviewItem } from '../../types';

export default function AdminReportsScreen() {
  const [stats, setStats] = useState<{
    users: { totalCustomers: number; totalArtists: number };
    bookings: { totalBookings: number; completedBookings: number };
    rentals: { totalRentals: number; activeRentals: number; overdueRentals: number };
    finance: {
      totalRevenue: number;
      serviceIncome: number;
      rentalIncome: number;
      depositsCollected: number;
      totalRefunds: number;
    };
  } | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setError('');
    try {
      const [statsRes, revRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/reviews'),
      ]);
      setStats(statsRes.data.data);
      setReviews(revRes.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const moderate = async (id: string, adminStatus: 'approved' | 'hidden') => {
    try {
      await api.patch(`/reviews/${id}/moderate`, { adminStatus });
      loadReports();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Header title="Reports & Analytics" subtitle="Revenue, deposits & review moderation" />
        <ErrorBanner message={error} onRetry={loadReports} />

        {loading ? (
          <LoadingState message="Loading analytics..." />
        ) : stats ? (
          <>
            <Card>
              <Text style={styles.sectionTitle}>Financial Summary</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Total Verified Revenue</Text>
                <Text style={styles.val}>{formatLKR(stats.finance.totalRevenue)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Beauty Service Income</Text>
                <Text style={styles.val}>{formatLKR(stats.finance.serviceIncome)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Saree Rental Income</Text>
                <Text style={styles.val}>{formatLKR(stats.finance.rentalIncome)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Security Deposits Collected</Text>
                <Text style={styles.val}>{formatLKR(stats.finance.depositsCollected)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Refunds Issued</Text>
                <Text style={styles.val}>{formatLKR(stats.finance.totalRefunds)}</Text>
              </View>
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Platform Activity</Text>
              <Text style={styles.meta}>
                Customers: {stats.users.totalCustomers} · Approved Artists:{' '}
                {stats.users.totalArtists}
              </Text>
              <Text style={styles.meta}>
                Bookings: {stats.bookings.totalBookings} ({stats.bookings.completedBookings}{' '}
                completed)
              </Text>
              <Text style={styles.meta}>
                Rentals: {stats.rentals.totalRentals} ({stats.rentals.activeRentals} active,{' '}
                {stats.rentals.overdueRentals} overdue)
              </Text>
            </Card>

            <SectionTitle title={`Reviews & Complaints (${reviews.length})`} />
            {reviews.map((rev) => (
              <Card key={rev._id}>
                <View style={styles.row}>
                  <Text style={styles.label}>
                    ★ {rev.rating}/5 ·{' '}
                    {typeof rev.customerId === 'object' ? rev.customerId.name : 'Customer'}
                  </Text>
                  <Badge
                    label={rev.isComplaint ? 'Complaint' : rev.adminStatus}
                    tone={rev.isComplaint ? 'danger' : 'pink'}
                  />
                </View>
                <Text style={styles.comment}>{rev.comment}</Text>
                <View style={styles.btnRow}>
                  <Button
                    title="Approve"
                    variant="secondary"
                    onPress={() => moderate(rev._id, 'approved')}
                    style={{ flex: 1, marginRight: 8, paddingVertical: 7 }}
                  />
                  <Button
                    title="Hide"
                    variant="outline"
                    onPress={() => moderate(rev._id, 'hidden')}
                    style={{ flex: 1, paddingVertical: 7 }}
                  />
                </View>
              </Card>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl },
  sectionTitle: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  label: { fontSize: 13, color: Colors.textMuted },
  val: { fontSize: 14, fontWeight: '700', color: Colors.primaryDark },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  comment: { fontSize: 13, color: Colors.text, marginTop: 6 },
  btnRow: { flexDirection: 'row', marginTop: 10 },
});
