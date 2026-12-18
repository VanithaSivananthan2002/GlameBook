import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  Chip,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
  formatLKR,
} from '../../../components/UI';
import { Colors, Spacing, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { BridalPackage } from '../../../types';

export default function BridalPackageDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [pkg, setPkg] = useState<BridalPackage | null>(null);
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/packages/${id}`)
      .then((res) => setPkg(res.data.data))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const toggleAddOn = (svcId: string) => {
    setSelectedAddOns((prev) =>
      prev.includes(svcId) ? prev.filter((x) => x !== svcId) : [...prev, svcId]
    );
  };

  const addOnTotal = pkg
    ? pkg.customizableAddOnServiceIds
        .filter((s) => selectedAddOns.includes(s._id))
        .reduce((sum, s) => sum + s.basePrice, 0)
    : 0;

  const finalPrice = pkg ? Math.max(0, pkg.basePrice - pkg.discountAmount) + addOnTotal : 0;

  const handleBookPackage = () => {
    if (!pkg || pkg.includedServiceIds.length === 0) return;
    router.push({
      pathname: '/(customer)/booking/create',
      params: {
        serviceId: pkg.includedServiceIds[0]._id,
        bridalPackageId: pkg._id,
      },
    });
  };

  return (
    <Screen>
      <Header title="Package Details" showBack />
      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState message="Loading bridal package..." />
      ) : pkg ? (
        <>
          <Image source={{ uri: pkg.imageUrl }} style={styles.hero} />
          <Card>
            <Badge label={`Tier ${pkg.tierNumber}`} tone="gold" />
            <Text style={styles.title}>{pkg.name}</Text>
            <Text style={styles.desc}>{pkg.description}</Text>

            <Text style={styles.subhead}>Included Beauty Services</Text>
            {pkg.includedServiceIds.map((svc) => (
              <Text key={svc._id} style={styles.item}>
                ✓ {svc.name} ({svc.durationMinutes} mins)
              </Text>
            ))}

            {pkg.includesSareeRental ? (
              <Text style={styles.item}>
                ✓ Includes Saree Rental ({pkg.allowedSareeCategories.join(', ')})
              </Text>
            ) : null}

            {pkg.customizableAddOnServiceIds.length > 0 ? (
              <>
                <Text style={styles.subhead}>Customize with Add-On Services</Text>
                <View style={styles.wrapRow}>
                  {pkg.customizableAddOnServiceIds.map((addon) => (
                    <View key={addon._id} style={{ marginBottom: 8 }}>
                      <Chip
                        label={`+ ${addon.name} (${formatLKR(addon.basePrice)})`}
                        active={selectedAddOns.includes(addon._id)}
                        onPress={() => toggleAddOn(addon._id)}
                      />
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            <View style={styles.totalBox}>
              <Text style={styles.totalLabel}>Customized Package Total</Text>
              <Text style={styles.totalVal}>{formatLKR(finalPrice)}</Text>
            </View>

            <Button
              title="Book This Bridal Package"
              icon="sparkles-outline"
              onPress={handleBookPackage}
            />

            {pkg.includesSareeRental ? (
              <Button
                title="Browse Included Sarees"
                variant="outline"
                onPress={() => router.push('/(customer)/sarees')}
                style={{ marginTop: 10 }}
              />
            ) : null}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: '100%',
    height: 210,
    borderRadius: 18,
    marginBottom: Spacing.md,
    backgroundColor: Colors.secondary,
  },
  title: {
    fontFamily: Typography.serif,
    fontSize: 21,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 8,
  },
  desc: { fontSize: 14, color: Colors.textMuted, marginTop: 6, lineHeight: 20 },
  subhead: {
    fontFamily: Typography.serif,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 14,
    marginBottom: 6,
  },
  item: { fontSize: 13, color: Colors.text, marginBottom: 4 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap' },
  totalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.secondary,
    borderRadius: 12,
    padding: 12,
    marginVertical: 14,
  },
  totalLabel: { fontSize: 14, fontWeight: '700', color: Colors.text },
  totalVal: { fontSize: 18, fontWeight: '700', color: Colors.primaryDark },
});
