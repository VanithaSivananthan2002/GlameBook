import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
} from '../../../components/UI';
import { Colors, Typography } from '../../../constants/theme';
import { api, extractErrorMessage } from '../../../services/api';
import { ArtistProfile } from '../../../types';

export default function ArtistListScreen() {
  const router = useRouter();
  const [artists, setArtists] = useState<ArtistProfile[]>([]);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadArtists = useCallback(async () => {
    setError('');
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (city.trim()) params.city = city.trim();
      const res = await api.get('/artists', { params });
      setArtists(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, city]);

  useEffect(() => {
    loadArtists();
  }, [loadArtists]);

  return (
    <Screen>
      <Header
        title="Beauty Artists"
        subtitle="Verified makeup, mehndi & saree draping artists"
        showBack
      />

      <Input
        placeholder="Search artist name or specialty..."
        value={search}
        onChangeText={setSearch}
      />
      <Input
        placeholder="Filter by city (e.g. Colombo, Kandy)..."
        value={city}
        onChangeText={setCity}
      />

      <ErrorBanner message={error} onRetry={loadArtists} />

      {loading ? (
        <LoadingState message="Finding beauty artists..." />
      ) : artists.length === 0 ? (
        <EmptyState
          title="No matching artists found"
          subtitle="Try adjusting your search or city filter."
        />
      ) : (
        artists.map((artist) => (
          <Card
            key={artist._id}
            onPress={() => router.push(`/(customer)/artists/${artist._id}`)}
          >
            <View style={styles.row}>
              <Image
                source={{
                  uri:
                    (typeof artist.userId === 'object' && artist.userId?.profileImage) ||
                    artist.portfolioImages?.[0]?.url ||
                    'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400',
                }}
                style={styles.avatar}
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.name}>{artist.displayName}</Text>
                <Text style={styles.meta}>
                  {artist.city} · {artist.experienceYears} yrs experience
                </Text>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={14} color={Colors.accent} />
                  <Text style={styles.rating}>
                    {artist.ratingAverage.toFixed(1)} ({artist.reviewCount} reviews)
                  </Text>
                </View>
                <View style={styles.tags}>
                  {artist.specialties.slice(0, 3).map((sp) => (
                    <Badge key={sp} label={sp} tone="pink" />
                  ))}
                </View>
              </View>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 66, height: 66, borderRadius: 33, backgroundColor: Colors.secondary },
  name: { fontFamily: Typography.serif, fontSize: 17, fontWeight: '700', color: Colors.text },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  rating: { fontSize: 12, fontWeight: '600', color: Colors.text, marginLeft: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
});
