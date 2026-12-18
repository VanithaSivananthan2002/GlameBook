import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Button,
  Card,
  ErrorBanner,
  Header,
  Screen,
  formatLKR,
} from '../../../../components/UI';
import { Colors, Spacing, Typography } from '../../../../constants/theme';
import { api, extractErrorMessage } from '../../../../services/api';

export default function RentalCheckoutScreen() {
  const params = useLocalSearchParams<{
    id: string;
    startDate: string;
    returnDate: string;
    deliveryAddress?: string;
    notes?: string;
    durationDays: string;
    rentalTotal: string;
    securityDeposit: string;
    totalPayable: string;
  }>();
  const router = useRouter();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleConfirmReservation = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/rentals', {
        sareeId: params.id,
        startDate: params.startDate,
        returnDate: params.returnDate,
        deliveryAddress: params.deliveryAddress || '',
        notes: params.notes || '',
      });
      const rental = res.data.data;
      router.replace(`/payment/rental/${rental._id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <Header
        title="Rental Checkout"
        subtitle="Review reservation & refundable security deposit"
        showBack
      />
      <ErrorBanner message={error} />

      <Card>
        <Text style={styles.sectionTitle}>Reservation Summary</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Start Date</Text>
          <Text style={styles.val}>{params.startDate}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Return Date</Text>
          <Text style={styles.val}>{params.returnDate}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Duration</Text>
          <Text style={styles.val}>{params.durationDays} days</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Saree Rental Charges</Text>
          <Text style={styles.val}>{formatLKR(Number(params.rentalTotal || 0))}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Refundable Security Deposit</Text>
          <Text style={styles.val}>{formatLKR(Number(params.securityDeposit || 0))}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.totalLabel}>Total Payable</Text>
          <Text style={styles.totalVal}>{formatLKR(Number(params.totalPayable || 0))}</Text>
        </View>
        <Text style={styles.note}>
          Note: The security deposit is held safely and refunded after GlamBook inspects the returned saree condition.
        </Text>
      </Card>

      <Button
        title="Reserve & Proceed to Payment"
        icon="shield-checkmark-outline"
        onPress={handleConfirmReservation}
        loading={submitting}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontFamily: Typography.serif,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  label: { fontSize: 13, color: Colors.textMuted },
  val: { fontSize: 14, fontWeight: '600', color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 10 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: Colors.text },
  totalVal: { fontSize: 18, fontWeight: '700', color: Colors.primaryDark },
  note: { fontSize: 12, color: Colors.textMuted, marginTop: 12, lineHeight: 18 },
});
