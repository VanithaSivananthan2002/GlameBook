import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
  SectionTitle,
  formatLKR,
} from '../../../components/UI';
import { Colors, Spacing, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { ArtistProfile, BeautyService } from '../../../types';

export default function ServiceDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [service, setService] = useState<BeautyService | null>(null);
  const [artists, setArtists] = useState<ArtistProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetails = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/services/${id}`);
      setService(res.data.data.service);
      setArtists(res.data.data.availableArtists || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  return (
    <Screen>
      <Header title="Service Details" showBack />
      <ErrorBanner message={error} onRetry={loadDetails} />

      {loading ? (
        <LoadingState message="Loading service details..." />
      ) : service ? (
        <>
          <Image source={{ uri: service.imageUrl }} style={styles.heroImage} />

          <Card>
            <View style={styles.rowBetween}>
              <Badge label={service.category} tone="pink" />
              <Text style={styles.duration}>{service.durationMinutes} mins</Text>
            </View>
            <Text style={styles.title}>{service.name}</Text>
            <Text style={styles.price}>{formatLKR(service.basePrice)}</Text>
            <Text style={styles.desc}>{service.description}</Text>

            <View style={styles.locRow}>
              {service.locationOptions.map((loc) => (
                <Badge
                  key={loc}
                  label={loc === 'home_visit' ? 'Home Visit Available' : 'Studio Visit'}
                  tone="gold"
                />
              ))}
            </View>

            <Button
              title="Book This Service"
              icon="calendar-outline"
              onPress={() =>
                router.push({
                  pathname: '/(customer)/booking/create',
                  params: { serviceId: service._id },
                })
              }
              style={{ marginTop: Spacing.md }}
            />
          </Card>

          <SectionTitle title={`Available Artists (${artists.length})`} />
          {artists.length === 0 ? (
            <EmptyState
              title="No artists assigned yet"
              subtitle="Artists who offer this service will appear here."
            />
          ) : (
            artists.map((artist) => {
              const offered = artist.servicesOffered.find(
                (s) =>
                  (typeof s.serviceId === 'string' ? s.serviceId : s.serviceId._id) ===
                  service._id
              );
              return (
                <Card
                  key={artist._id}
                  onPress={() => router.push(`/(customer)/artists/${artist._id}`)}
                >
                  <View style={styles.artistRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.artistName}>{artist.displayName}</Text>
                      <Text style={styles.muted}>
                        {artist.city} · {artist.experienceYears} yrs exp
                      </Text>
                      <View style={styles.ratingRow}>
                        <Ionicons name="star" size={14} color={Colors.accent} />
                        <Text style={styles.rating}>
                          {artist.ratingAverage.toFixed(1)} ({artist.reviewCount})
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.artistPrice}>
                        {formatLKR(offered?.customPrice ?? service.basePrice)}
                      </Text>
                      <Button
                        title="Select"
                        variant="secondary"
                        onPress={() =>
                          router.push({
                            pathname: '/(customer)/booking/create',
                            params: { serviceId: service._id, artistId: artist._id },
                          })
                        }
                        style={{ paddingVertical: 6, paddingHorizontal: 14, marginTop: 6 }}
                      />
                    </View>
                  </View>
                </Card>
              );
            })
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroImage: {
    width: '100%',
    height: 220,
    borderRadius: 18,
    marginBottom: Spacing.md,
    backgroundColor: Colors.secondary,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  duration: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  title: {
    fontFamily: Typography.serif,
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 8,
  },
  price: { fontSize: 18, fontWeight: '700', color: Colors.primaryDark, marginTop: 4 },
  desc: { fontSize: 14, color: Colors.textMuted, lineHeight: 21, marginTop: 8 },
  locRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  artistRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  artistName: {
    fontFamily: Typography.serif,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  muted: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  rating: { fontSize: 12, fontWeight: '600', color: Colors.text, marginLeft: 4 },
  artistPrice: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark },
});
