import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Header,
  Input,
  Screen,
  formatLKR,
} from '../../../../components/UI';
import { Colors, Spacing, Typography } from '../../../../constants/theme';
import { useAuth } from '../../../../contexts/AuthContext';
import { api, extractErrorMessage } from '../../../../services/api';

interface AvailabilityResult {
  available: boolean;
  reason?: string;
  durationDays: number;
  dailyRate: number;
  rentalTotal: number;
  securityDeposit: number;
  totalPayable: number;
}

export default function RentalDateSelectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();

  const [startDate, setStartDate] = useState(() => {
    const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [returnDate, setReturnDate] = useState(() => {
    const d = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const handleCheckAvailability = async () => {
    setError('');
    setAvailability(null);
    setChecking(true);
    try {
      const res = await api.get(`/sarees/${id}/availability`, {
        params: { startDate: startDate.trim(), returnDate: returnDate.trim() },
      });
      setAvailability(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  const proceedToCheckout = () => {
    if (!availability?.available) return;
    router.push({
      pathname: '/(customer)/sarees/checkout/[id]',
      params: {
        id: String(id),
        startDate: startDate.trim(),
        returnDate: returnDate.trim(),
        deliveryAddress: deliveryAddress.trim(),
        notes: notes.trim(),
        durationDays: String(availability.durationDays),
        rentalTotal: String(availability.rentalTotal),
        securityDeposit: String(availability.securityDeposit),
        totalPayable: String(availability.totalPayable),
      },
    });
  };

  return (
    <Screen>
      <Header
        title="Rental Dates"
        subtitle="Check availability & calculate rental charges"
        showBack
      />
      <ErrorBanner message={error} />

      <Card>
        <Input
          label="Rental Start Date (YYYY-MM-DD)"
          value={startDate}
          onChangeText={setStartDate}
          placeholder="2027-07-10"
        />
        <Input
          label="Return Date (YYYY-MM-DD)"
          value={returnDate}
          onChangeText={setReturnDate}
          placeholder="2027-07-12"
        />
        <Input
          label="Delivery / Pickup Notes & Address"
          value={deliveryAddress}
          onChangeText={setDeliveryAddress}
          multiline
        />
        <Input
          label="Blouse / Alteration Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
        />

        <Button
          title="Check Availability"
          onPress={handleCheckAvailability}
          loading={checking}
          variant="secondary"
        />
      </Card>

      {availability ? (
        <Card>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Availability Result</Text>
            <Badge
              label={availability.available ? 'Available' : 'Unavailable'}
              tone={availability.available ? 'success' : 'danger'}
            />
          </View>

          {!availability.available ? (
            <Text style={styles.unavailText}>{availability.reason}</Text>
          ) : (
            <>
              <View style={styles.rowBetween}>
                <Text style={styles.label}>Duration</Text>
                <Text style={styles.val}>{availability.durationDays} days</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.label}>Rental Charges ({formatLKR(availability.dailyRate)}/day)</Text>
                <Text style={styles.val}>{formatLKR(availability.rentalTotal)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.label}>Refundable Security Deposit</Text>
                <Text style={styles.val}>{formatLKR(availability.securityDeposit)}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.rowBetween}>
                <Text style={styles.totalLabel}>Total Payable</Text>
                <Text style={styles.totalVal}>{formatLKR(availability.totalPayable)}</Text>
              </View>

              <Button
                title="Continue to Rental Checkout"
                onPress={proceedToCheckout}
                style={{ marginTop: Spacing.md }}
              />
            </>
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: { fontSize: 13, color: Colors.textMuted },
  val: { fontSize: 14, fontWeight: '600', color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 10 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: Colors.text },
  totalVal: { fontSize: 18, fontWeight: '700', color: Colors.primaryDark },
  unavailText: { fontSize: 13, color: Colors.danger, marginTop: 8 },
});
