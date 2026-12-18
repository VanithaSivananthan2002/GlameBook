import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  Chip,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
  formatLKR,
} from '../../../components/UI';
import { Colors, Spacing, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';

interface SummaryData {
  currency: string;
  breakdown: {
    serviceCharges: number;
    sareeRentalCharges: number;
    securityDeposit: number;
    additionalCharges: number;
  };
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  suggestedAdvanceAmount: number;
}

export default function PaymentScreen() {
  const { type, id } = useLocalSearchParams<{ type: 'booking' | 'rental'; id: string }>();
  const router = useRouter();

  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'payhere' | 'bank_transfer' | 'cash'>('payhere');
  const [paymentOption, setPaymentOption] = useState<'advance' | 'full'>('advance');
  const [bankRef, setBankRef] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setError('');
    try {
      const query = type === 'rental' ? `rentalId=${id}` : `bookingId=${id}`;
      const res = await api.get(`/payments/summary?${query}`);
      setSummary(res.data.data);
      if (res.data.data.suggestedAdvanceAmount <= 0) {
        setPaymentOption('full');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [type, id]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const payableNow = summary
    ? paymentOption === 'advance' && summary.suggestedAdvanceAmount > 0
      ? summary.suggestedAdvanceAmount
      : summary.balanceDue
    : 0;

  const handleCheckout = async () => {
    if (!summary || payableNow <= 0) {
      Alert.alert('Paid', 'There is no remaining balance due.');
      return;
    }
    if (paymentMethod === 'bank_transfer' && !bankRef.trim()) {
      setError('Please enter your bank transfer reference number.');
      return;
    }

    setError('');
    setProcessing(true);
    try {
      const res = await api.post('/payments', {
        ...(type === 'rental' ? { rentalId: id } : { bookingId: id }),
        paymentMethod,
        paymentType: paymentOption,
        amount: payableNow,
        bankTransferReference: bankRef.trim() || undefined,
      });

      const { payment, payherePayload } = res.data.data;

      if (paymentMethod === 'payhere' && payherePayload) {
        Alert.alert(
          'PayHere Checkout',
          `Order ${payherePayload.order_id} initialized for ${formatLKR(payableNow)}.\n\nChoose how to proceed:`,
          [
            {
              text: 'Open PayHere Gateway',
              onPress: () => {
                Linking.openURL(payherePayload.checkoutUrl).catch(() => undefined);
                router.back();
              },
            },
            {
              text: 'Verify Sandbox Payment',
              onPress: async () => {
                try {
                  await api.post(`/payments/${payment._id}/payhere-sandbox-confirm`);
                  Alert.alert('Payment Verified', 'Your PayHere payment is confirmed!', [
                    { text: 'Done', onPress: () => router.back() },
                  ]);
                } catch (err) {
                  setError(extractErrorMessage(err));
                }
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Payment Recorded',
          `Payment ${payment.paymentCode} (${formatLKR(payableNow)}) has been recorded and sent to Admin for verification.`,
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Screen>
      <Header
        title="Payment Checkout"
        subtitle="Secure Sri Lankan LKR payment summary"
        showBack
      />
      <ErrorBanner message={error} onRetry={loadSummary} />

      {loading ? (
        <LoadingState message="Calculating payment breakdown..." />
      ) : summary ? (
        <>
          <Card>
            <Text style={styles.sectionTitle}>Itemized Breakdown</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Beauty Service Charges</Text>
              <Text style={styles.rowValue}>{formatLKR(summary.breakdown.serviceCharges)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Saree Rental Charges</Text>
              <Text style={styles.rowValue}>{formatLKR(summary.breakdown.sareeRentalCharges)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Refundable Security Deposit</Text>
              <Text style={styles.rowValue}>{formatLKR(summary.breakdown.securityDeposit)}</Text>
            </View>
            {summary.breakdown.additionalCharges > 0 ? (
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Additional Charges</Text>
                <Text style={styles.rowValue}>
                  {formatLKR(summary.breakdown.additionalCharges)}
                </Text>
              </View>
            ) : null}
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Total Order Amount</Text>
              <Text style={styles.rowValueBold}>{formatLKR(summary.totalAmount)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Already Paid</Text>
              <Text style={[styles.rowValue, { color: Colors.success }]}>
                - {formatLKR(summary.paidAmount)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.totalLabel}>Balance Due</Text>
              <Text style={styles.totalValue}>{formatLKR(summary.balanceDue)}</Text>
            </View>
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Payment Amount</Text>
            <View style={styles.chipsRow}>
              {summary.suggestedAdvanceAmount > 0 ? (
                <Chip
                  label={`Advance (${formatLKR(summary.suggestedAdvanceAmount)})`}
                  active={paymentOption === 'advance'}
                  onPress={() => setPaymentOption('advance')}
                />
              ) : null}
              <Chip
                label={`Full Balance (${formatLKR(summary.balanceDue)})`}
                active={paymentOption === 'full'}
                onPress={() => setPaymentOption('full')}
              />
            </View>

            <Text style={[styles.sectionTitle, { marginTop: Spacing.md }]}>Payment Method</Text>
            <View style={styles.chipsRow}>
              <Chip
                label="PayHere Online"
                active={paymentMethod === 'payhere'}
                onPress={() => setPaymentMethod('payhere')}
              />
              <Chip
                label="Bank Transfer"
                active={paymentMethod === 'bank_transfer'}
                onPress={() => setPaymentMethod('bank_transfer')}
              />
              <Chip
                label="Cash"
                active={paymentMethod === 'cash'}
                onPress={() => setPaymentMethod('cash')}
              />
            </View>

            {paymentMethod === 'payhere' ? (
              <View style={styles.infoBox}>
                <Badge label="PayHere Sri Lanka" tone="gold" />
                <Text style={styles.infoText}>
                  Pay securely with Visa, Mastercard, Genie, FriMi, or Lankan bank accounts via PayHere. Card numbers are never stored on GlamBook servers.
                </Text>
              </View>
            ) : null}

            {paymentMethod === 'bank_transfer' ? (
              <View style={{ marginTop: Spacing.sm }}>
                <Text style={styles.infoText}>
                  Bank: Commercial Bank · Account: GlamBook Pvt Ltd (8001234567) · Branch: Kollupitiya
                </Text>
                <Input
                  label="Transfer Reference / Slip No."
                  placeholder="e.g. TXN-984512"
                  value={bankRef}
                  onChangeText={setBankRef}
                />
              </View>
            ) : null}

            {paymentMethod === 'cash' ? (
              <Text style={styles.infoText}>
                Pay cash at studio reception or upon home visit / saree collection. Admin will verify receipt.
              </Text>
            ) : null}
          </Card>

          <Button
            title={`Pay ${formatLKR(payableNow)}`}
            onPress={handleCheckout}
            loading={processing}
            disabled={payableNow <= 0}
            icon="shield-checkmark-outline"
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontFamily: Typography.serif,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  rowLabel: { fontSize: 14, color: Colors.textMuted },
  rowValue: { fontSize: 14, fontWeight: '600', color: Colors.text },
  rowValueBold: { fontSize: 15, fontWeight: '700', color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 10 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: Colors.text },
  totalValue: { fontSize: 18, fontWeight: '700', color: Colors.primaryDark },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  infoBox: {
    marginTop: Spacing.md,
    backgroundColor: Colors.accentSoft,
    padding: 12,
    borderRadius: 12,
  },
  infoText: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 8,
    lineHeight: 19,
  },
});
