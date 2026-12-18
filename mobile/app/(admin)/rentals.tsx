import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { SareeRental } from '../../types';

export default function AdminRentalManagementScreen() {
  const [rentals, setRentals] = useState<SareeRental[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRentals = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/rentals');
      setRentals(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRentals();
  }, [loadRentals]);

  const updateLifecycle = async (id: string, payload: Record<string, unknown>, msg: string) => {
    try {
      await api.patch(`/rentals/${id}/lifecycle`, payload);
      Alert.alert('Updated', msg);
      loadRentals();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Header title="Rental Management" subtitle="Collections, returns & deposit refunds" />
        <ErrorBanner message={error} onRetry={loadRentals} />

        {loading ? (
          <LoadingState message="Loading saree rentals..." />
        ) : rentals.length === 0 ? (
          <EmptyState title="No saree rentals recorded yet" />
        ) : (
          rentals.map((r) => (
            <Card key={r._id}>
              <View style={styles.rowBetween}>
                <Text style={styles.code}>{r.rentalCode}</Text>
                <Badge label={r.status} tone={getStatusTone(r.status)} />
              </View>
              <Text style={styles.title}>
                {typeof r.sareeId === 'object' ? r.sareeId.name : 'Saree'}
              </Text>
              <Text style={styles.meta}>
                Customer: {typeof r.customerId === 'object' ? r.customerId.name : 'Customer'}
              </Text>
              <Text style={styles.meta}>
                Dates: {r.startDate} → {r.returnDate} ({r.durationDays} days)
              </Text>
              <Text style={styles.meta}>
                Total: {formatLKR(r.totalPayable)} · Deposit: {formatLKR(r.securityDeposit)} ({r.depositStatus})
              </Text>

              <View style={styles.btnRow}>
                {r.status === 'Confirmed' ? (
                  <Button
                    title="Mark Collected"
                    onPress={() =>
                      updateLifecycle(r._id, { status: 'Collected' }, 'Saree marked as collected.')
                    }
                    style={{ flex: 1, paddingVertical: 8 }}
                  />
                ) : null}

                {r.status === 'Collected' ? (
                  <>
                    <Button
                      title="Returned (Good)"
                      onPress={() =>
                        updateLifecycle(
                          r._id,
                          { status: 'Returned', returnCondition: 'good' },
                          'Return condition recorded as Good.'
                        )
                      }
                      style={{ flex: 1, marginRight: 6, paddingVertical: 8 }}
                    />
                    <Button
                      title="Damaged"
                      variant="danger"
                      onPress={() =>
                        updateLifecycle(
                          r._id,
                          {
                            status: 'Returned',
                            returnCondition: 'damaged',
                            damageNotes: 'Requires repair/cleaning',
                            lateFee: 3000,
                          },
                          'Damage recorded.'
                        )
                      }
                      style={{ flex: 1, paddingVertical: 8 }}
                    />
                  </>
                ) : null}

                {r.status === 'Returned' ? (
                  <Button
                    title="Confirm Inspection & Refund Deposit"
                    variant="gold"
                    onPress={() =>
                      updateLifecycle(
                        r._id,
                        { status: 'Completed' },
                        'Inspection confirmed & security deposit refund processed!'
                      )
                    }
                    style={{ flex: 1, paddingVertical: 8 }}
                  />
                ) : null}
              </View>
            </Card>
          ))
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
  title: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 4 },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 3 },
  btnRow: { flexDirection: 'row', marginTop: 10 },
});
