import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text } from 'react-native';
import {
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
} from '../../../../components/UI';
import { Colors, Spacing } from '../../../../constants/theme';
import { api, extractErrorMessage } from '../../../../services/api';
import { ArtistProfile } from '../../../../types';

export default function ArtistPortfolioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [artist, setArtist] = useState<ArtistProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/artists/${id}`)
      .then((res) => setArtist(res.data.data.artist))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <Screen>
      <Header
        title="Artist Portfolio"
        subtitle={artist?.displayName}
        showBack
      />
      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState message="Loading portfolio..." />
      ) : !artist || artist.portfolioImages.length === 0 ? (
        <EmptyState title="No portfolio photos yet" />
      ) : (
        artist.portfolioImages.map((img, idx) => (
          <Card key={img._id || idx}>
            <Image source={{ uri: img.url }} style={styles.photo} />
            {img.caption ? <Text style={styles.caption}>{img.caption}</Text> : null}
            {img.category ? <Text style={styles.cat}>{img.category}</Text> : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    height: 280,
    borderRadius: 14,
    backgroundColor: Colors.secondary,
  },
  caption: { fontSize: 14, fontWeight: '600', color: Colors.text, marginTop: Spacing.sm },
  cat: { fontSize: 12, color: Colors.primaryDark, marginTop: 2 },
});
