import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
  SectionTitle,
  formatLKR,
  getStatusTone,
} from '../../../components/UI';
import { Colors, Spacing, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { ReviewItem, Saree } from '../../../types';

export default function SareeDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [saree, setSaree] = useState<Saree | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSaree = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/sarees/${id}`);
      setSaree(res.data.data.saree);
      setReviews(res.data.data.reviews || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSaree();
  }, [loadSaree]);

  return (
    <Screen>
      <Header title="Saree Details" showBack />
      <ErrorBanner message={error} onRetry={loadSaree} />

      {loading ? (
        <LoadingState message="Loading saree gallery..." />
      ) : saree ? (
        <>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {saree.images.map((img, idx) => (
              <Image key={idx} source={{ uri: img.url }} style={styles.galleryImage} />
            ))}
          </ScrollView>

          <Card>
            <View style={styles.rowBetween}>
              <Badge label={saree.category} tone="gold" />
              <Badge label={saree.status} tone={getStatusTone(saree.status)} />
            </View>
            <Text style={styles.title}>{saree.name}</Text>
            <Text style={styles.code}>Saree ID: {saree.sareeCode}</Text>

            <View style={styles.priceBox}>
              <View>
                <Text style={styles.priceLabel}>Rental Rate</Text>
                <Text style={styles.priceVal}>{formatLKR(saree.rentalPricePerDay)} / day</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.priceLabel}>Refundable Deposit</Text>
                <Text style={styles.depositVal}>{formatLKR(saree.securityDeposit)}</Text>
              </View>
            </View>

            <Text style={styles.desc}>{saree.description}</Text>

            <View style={styles.specGrid}>
              <Text style={styles.spec}>Colour: {saree.colour}</Text>
              <Text style={styles.spec}>Material: {saree.material}</Text>
              {saree.design ? <Text style={styles.spec}>Design: {saree.design}</Text> : null}
              <Text style={styles.spec}>Size / Length: {saree.sizeOrLength}</Text>
            </View>

            <Text style={styles.termsTitle}>Rental Terms</Text>
            <Text style={styles.terms}>{saree.rentalTerms}</Text>

            <Button
              title="Select Rental Dates & Reserve"
              icon="calendar-outline"
              onPress={() => router.push(`/(customer)/sarees/reserve/${saree._id}`)}
              disabled={saree.status === 'maintenance' || saree.status === 'unavailable'}
              style={{ marginTop: Spacing.md }}
            />
          </Card>

          <SectionTitle
            title={`Reviews (${reviews.length})`}
            actionLabel="Write Review"
            onAction={() =>
              router.push({
                pathname: '/reviews/create',
                params: { sareeId: saree._id, targetName: saree.name },
              })
            }
          />
          {reviews.length === 0 ? (
            <Card>
              <Text style={styles.spec}>No reviews yet for this saree.</Text>
            </Card>
          ) : (
            reviews.map((rev) => (
              <Card key={rev._id}>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={14} color={Colors.accent} />
                  <Text style={styles.ratingText}>
                    {rev.rating}/5 ·{' '}
                    {typeof rev.customerId === 'object' ? rev.customerId.name : 'Customer'}
                  </Text>
                </View>
                <Text style={styles.desc}>{rev.comment}</Text>
              </Card>
            ))
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  galleryImage: {
    width: 320,
    height: 260,
    borderRadius: 18,
    marginRight: 10,
    marginBottom: Spacing.md,
    backgroundColor: Colors.secondary,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: {
    fontFamily: Typography.serif,
    fontSize: 21,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 8,
  },
  code: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  priceBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.secondary,
    borderRadius: 12,
    padding: 12,
    marginVertical: 12,
  },
  priceLabel: { fontSize: 11, color: Colors.textMuted },
  priceVal: { fontSize: 17, fontWeight: '700', color: Colors.primaryDark, marginTop: 2 },
  depositVal: { fontSize: 15, fontWeight: '700', color: Colors.text, marginTop: 2 },
  desc: { fontSize: 14, color: Colors.text, lineHeight: 20 },
  specGrid: { marginTop: 12, gap: 4 },
  spec: { fontSize: 13, color: Colors.textMuted },
  termsTitle: { fontSize: 13, fontWeight: '700', color: Colors.text, marginTop: 12 },
  terms: { fontSize: 12, color: Colors.textMuted, marginTop: 4, lineHeight: 18 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  ratingText: { fontSize: 13, fontWeight: '600', color: Colors.text, marginLeft: 4 },
});
