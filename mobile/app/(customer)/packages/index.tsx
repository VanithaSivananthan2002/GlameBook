import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
  formatLKR,
} from '../../../components/UI';
import { Colors, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { BridalPackage } from '../../../types';

export default function BridalPackagesScreen() {
  const router = useRouter();
  const [packages, setPackages] = useState<BridalPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPackages = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/packages');
      setPackages(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPackages();
  }, [loadPackages]);

  return (
    <Screen>
      <Header
        title="Bridal Packages"
        subtitle="Curated combined suites for your wedding day"
        showBack
      />
      <ErrorBanner message={error} onRetry={loadPackages} />

      {loading ? (
        <LoadingState message="Loading bridal suites..." />
      ) : packages.length === 0 ? (
        <EmptyState title="No bridal packages available right now" />
      ) : (
        packages.map((pkg) => (
          <Card
            key={pkg._id}
            onPress={() => router.push(`/(customer)/packages/${pkg._id}`)}
          >
            <Image source={{ uri: pkg.imageUrl }} style={styles.image} />
            <View style={styles.rowBetween}>
              <Badge label={`Package Tier ${pkg.tierNumber}`} tone="gold" />
              {pkg.includesSareeRental ? <Badge label="Includes Saree Rental" tone="pink" /> : null}
            </View>
            <Text style={styles.title}>{pkg.name}</Text>
            <Text style={styles.desc}>{pkg.description}</Text>

            <View style={styles.highlights}>
              {pkg.highlights.map((h) => (
                <Text key={h} style={styles.highlightItem}>
                  • {h}
                </Text>
              ))}
            </View>

            <View style={[styles.rowBetween, { marginTop: 10 }]}>
              <Text style={styles.price}>
                {formatLKR(Math.max(0, pkg.basePrice - pkg.discountAmount))}
              </Text>
              {pkg.discountAmount > 0 ? (
                <Text style={styles.save}>Save {formatLKR(pkg.discountAmount)}</Text>
              ) : null}
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: 170,
    borderRadius: 14,
    marginBottom: 10,
    backgroundColor: Colors.secondary,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: {
    fontFamily: Typography.serif,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 8,
  },
  desc: { fontSize: 13, color: Colors.textMuted, marginTop: 4, lineHeight: 19 },
  highlights: { marginTop: 8, gap: 2 },
  highlightItem: { fontSize: 12, color: Colors.text },
  price: { fontSize: 17, fontWeight: '700', color: Colors.primaryDark },
  save: { fontSize: 12, fontWeight: '700', color: Colors.success },
});
