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
import { SareeRental } from '../../../types';

export default function RentalDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [rental, setRental] = useState<SareeRental | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRental = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/rentals/${id}`);
      setRental(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRental();
  }, [loadRental]);

  const handleCancel = () => {
    Alert.alert('Cancel Rental', 'Are you sure you want to cancel this saree reservation?', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Rental',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.post(`/rentals/${id}/cancel`);
            loadRental();
          } catch (err) {
            setError(extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <Header title="Rental Details" showBack />
      <ErrorBanner message={error} onRetry={loadRental} />

      {loading ? (
        <LoadingState message="Loading saree rental..." />
      ) : rental ? (
        <>
          <Card>
            <View style={styles.row}>
              <Text style={styles.code}>{rental.rentalCode}</Text>
              <Badge label={rental.status} tone={getStatusTone(rental.status)} />
            </View>
            <Text style={styles.title}>
              {typeof rental.sareeId === 'object' ? rental.sareeId.name : 'Saree'}
            </Text>
            <Text style={styles.meta}>
              Dates: {rental.startDate} → {rental.returnDate} ({rental.durationDays} days)
            </Text>
            <Text style={styles.meta}>
              Return Condition: {rental.returnCondition}
            </Text>
            {rental.damageNotes ? (
              <Text style={styles.meta}>Inspection Notes: {rental.damageNotes}</Text>
            ) : null}
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Charges & Security Deposit</Text>
            <View style={styles.row}>
              <Text style={styles.meta}>Rental Total</Text>
              <Text style={styles.val}>{formatLKR(rental.rentalTotal)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.meta}>Security Deposit ({rental.depositStatus})</Text>
              <Text style={styles.val}>{formatLKR(rental.securityDeposit)}</Text>
            </View>
            {rental.lateFee > 0 ? (
              <View style={styles.row}>
                <Text style={styles.meta}>Late / Damage Fee</Text>
                <Text style={styles.val}>{formatLKR(rental.lateFee)}</Text>
              </View>
            ) : null}
            {rental.refundAmount > 0 ? (
              <View style={styles.row}>
                <Text style={styles.meta}>Deposit Refunded</Text>
                <Text style={[styles.val, { color: Colors.success }]}>
                  {formatLKR(rental.refundAmount)}
                </Text>
              </View>
            ) : null}
            <View style={styles.row}>
              <Text style={styles.meta}>Paid Amount</Text>
              <Text style={styles.val}>{formatLKR(rental.paidAmount)}</Text>
            </View>
          </Card>

          {rental.paidAmount < rental.totalPayable && rental.status !== 'Cancelled' ? (
            <Button
              title="Complete Rental Payment"
              icon="card-outline"
              onPress={() => router.push(`/payment/rental/${rental._id}`)}
              style={{ marginBottom: 10 }}
            />
          ) : null}

          {['Pending', 'Confirmed'].includes(rental.status) ? (
            <Button title="Cancel Reservation" variant="danger" onPress={handleCancel} />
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
});
