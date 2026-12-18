import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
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
import { PaymentRecord } from '../../types';

export default function AdminPaymentManagementScreen() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPayments = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/payments');
      setPayments(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const updatePayment = async (id: string, status: 'verified' | 'failed' | 'refunded') => {
    try {
      await api.patch(`/payments/${id}/verify`, { status });
      Alert.alert('Updated', `Payment marked as ${status}.`);
      loadPayments();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Screen>
      <Header title="Payment Management" subtitle="Verify transfers, cash & refunds" showBack />
      <ErrorBanner message={error} onRetry={loadPayments} />

      {loading ? (
        <LoadingState message="Loading payments..." />
      ) : payments.length === 0 ? (
        <EmptyState title="No payment records yet" />
      ) : (
        payments.map((p) => (
          <Card key={p._id}>
            <View style={styles.rowBetween}>
              <Text style={styles.code}>{p.paymentCode}</Text>
              <Badge label={p.status} tone={getStatusTone(p.status)} />
            </View>
            <Text style={styles.amount}>{formatLKR(p.amount)}</Text>
            <Text style={styles.meta}>
              Method: {p.paymentMethod.toUpperCase()} · Type: {p.paymentType}
            </Text>
            {p.bankTransferReference ? (
              <Text style={styles.meta}>Bank Ref: {p.bankTransferReference}</Text>
            ) : null}
            <Text style={styles.meta}>
              Breakdown — Services: {formatLKR(p.breakdown.serviceCharges)} | Rental:{' '}
              {formatLKR(p.breakdown.sareeRentalCharges)} | Deposit:{' '}
              {formatLKR(p.breakdown.securityDeposit)}
            </Text>

            {p.status === 'pending' ? (
              <View style={styles.btnRow}>
                <Button
                  title="Verify Payment"
                  onPress={() => updatePayment(p._id, 'verified')}
                  style={{ flex: 1, marginRight: 8, paddingVertical: 8 }}
                />
                <Button
                  title="Reject"
                  variant="danger"
                  onPress={() => updatePayment(p._id, 'failed')}
                  style={{ flex: 1, paddingVertical: 8 }}
                />
              </View>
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
  amount: { fontFamily: Typography.serif, fontSize: 18, fontWeight: '700', color: Colors.primaryDark, marginTop: 6 },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 3 },
  btnRow: { flexDirection: 'row', marginTop: 10 },
});
