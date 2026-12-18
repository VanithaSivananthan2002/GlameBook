import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
} from '../../../components/UI';
import { Colors, Spacing, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { ArtistProfile, ReviewItem } from '../../../types';

export default function ArtistProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [artist, setArtist] = useState<ArtistProfile | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadArtist = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/artists/${id}`);
      setArtist(res.data.data.artist);
      setReviews(res.data.data.reviews || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadArtist();
  }, [loadArtist]);

  return (
    <Screen>
      <Header title="Artist Profile" showBack />
      <ErrorBanner message={error} onRetry={loadArtist} />

      {loading ? (
        <LoadingState message="Loading artist profile..." />
      ) : artist ? (
        <>
          <Card>
            <View style={styles.topRow}>
              <Image
                source={{
                  uri:
                    (typeof artist.userId === 'object' && artist.userId?.profileImage) ||
                    artist.portfolioImages?.[0]?.url ||
                    'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400',
                }}
                style={styles.avatar}
              />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.name}>{artist.displayName}</Text>
                <Text style={styles.meta}>
                  {artist.city} · {artist.experienceYears} yrs experience
                </Text>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={15} color={Colors.accent} />
                  <Text style={styles.rating}>
                    {artist.ratingAverage.toFixed(1)} ({artist.reviewCount} reviews)
                  </Text>
                </View>
              </View>
            </View>

            <Text style={styles.bio}>{artist.bio || 'Certified GlamBook Beauty Artist'}</Text>
            {artist.studioAddress ? (
              <Text style={styles.studio}>Studio: {artist.studioAddress}</Text>
            ) : null}

            <View style={styles.tags}>
              {artist.specialties.map((sp) => (
                <Badge key={sp} label={sp} tone="gold" />
              ))}
            </View>
          </Card>

          <SectionTitle
            title={`Portfolio (${artist.portfolioImages.length})`}
            actionLabel="Full Gallery"
            onAction={() => router.push(`/(customer)/artists/portfolio/${artist._id}`)}
          />
          {artist.portfolioImages.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              {artist.portfolioImages.map((img, idx) => (
                <Pressable
                  key={img._id || idx}
                  onPress={() => router.push(`/(customer)/artists/portfolio/${artist._id}`)}
                >
                  <Image source={{ uri: img.url }} style={styles.portfolioThumb} />
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <Card>
              <Text style={styles.meta}>No portfolio images uploaded yet.</Text>
            </Card>
          )}

          <SectionTitle title="Services & Rates" />
          {artist.servicesOffered.map((item, idx) => {
            const svc = typeof item.serviceId === 'object' ? item.serviceId : null;
            const svcId = typeof item.serviceId === 'string' ? item.serviceId : item.serviceId._id;
            return (
              <Card key={svcId + idx}>
                <View style={styles.svcRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.svcName}>{svc?.name || 'Beauty Service'}</Text>
                    <Text style={styles.meta}>
                      {item.durationMinutes} mins ·{' '}
                      {[
                        item.studioAvailable ? 'Studio' : '',
                        item.homeVisitAvailable ? 'Home Visit' : '',
                      ]
                        .filter(Boolean)
                        .join(' & ')}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.price}>{formatLKR(item.customPrice)}</Text>
                    <Button
                      title="Book"
                      variant="primary"
                      onPress={() =>
                        router.push({
                          pathname: '/(customer)/booking/create',
                          params: { serviceId: svcId, artistId: artist._id },
                        })
                      }
                      style={{ paddingVertical: 7, paddingHorizontal: 16, marginTop: 6 }}
                    />
                  </View>
                </View>
              </Card>
            );
          })}

          <SectionTitle
            title={`Reviews (${reviews.length})`}
            actionLabel="Write Review"
            onAction={() =>
              router.push({
                pathname: '/reviews/create',
                params: { artistId: artist._id, targetName: artist.displayName },
              })
            }
          />
          {reviews.length === 0 ? (
            <Card>
              <Text style={styles.meta}>No reviews yet. Be the first to review!</Text>
            </Card>
          ) : (
            reviews.map((rev) => (
              <Card key={rev._id}>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={14} color={Colors.accent} />
                  <Text style={styles.rating}>
                    {rev.rating}/5 · {typeof rev.customerId === 'object' ? rev.customerId.name : 'Customer'}
                  </Text>
                </View>
                <Text style={styles.bio}>{rev.comment}</Text>
              </Card>
            ))
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 74, height: 74, borderRadius: 37, backgroundColor: Colors.secondary },
  name: { fontFamily: Typography.serif, fontSize: 20, fontWeight: '700', color: Colors.text },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 3 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  rating: { fontSize: 13, fontWeight: '600', color: Colors.text, marginLeft: 4 },
  bio: { fontSize: 14, color: Colors.text, lineHeight: 20, marginTop: 10 },
  studio: { fontSize: 12, color: Colors.primaryDark, fontWeight: '600', marginTop: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  portfolioThumb: {
    width: 140,
    height: 160,
    borderRadius: 14,
    marginRight: 10,
    backgroundColor: Colors.secondary,
  },
  svcRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  svcName: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text },
  price: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark },
});
