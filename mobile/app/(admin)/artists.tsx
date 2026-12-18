import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
  getStatusTone,
} from '../../components/UI';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { ArtistProfile } from '../../types';

export default function AdminArtistManagementScreen() {
  const [artists, setArtists] = useState<ArtistProfile[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadArtists = useCallback(async () => {
    setError('');
    try {
      const params = filter === 'all' ? {} : { approvalStatus: filter };
      const res = await api.get('/admin/artists', { params });
      setArtists(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadArtists();
  }, [loadArtists]);

  const handleApproval = async (artistId: string, approvalStatus: 'approved' | 'rejected') => {
    try {
      await api.patch(`/admin/artists/${artistId}/approval`, {
        approvalStatus,
        ...(approvalStatus === 'rejected'
          ? { rejectionReason: 'Incomplete artist details or portfolio.' }
          : {}),
      });
      Alert.alert('Updated', `Artist ${approvalStatus}.`);
      loadArtists();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Header title="Artist Management" subtitle="Approve or review beauty artists" />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
            <Chip
              key={status}
              label={status.toUpperCase()}
              active={filter === status}
              onPress={() => setFilter(status)}
            />
          ))}
        </ScrollView>

        <ErrorBanner message={error} onRetry={loadArtists} />

        {loading ? (
          <LoadingState message="Loading beauty artists..." />
        ) : artists.length === 0 ? (
          <EmptyState title="No artists in this filter" />
        ) : (
          artists.map((a) => (
            <Card key={a._id}>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{a.displayName}</Text>
                <Badge label={a.approvalStatus} tone={getStatusTone(a.approvalStatus)} />
              </View>
              <Text style={styles.meta}>
                {typeof a.userId === 'object' ? `${a.userId.name} · ${a.userId.email}` : ''}
              </Text>
              <Text style={styles.meta}>
                {a.city} · {a.experienceYears} yrs exp · Rating ★ {a.ratingAverage.toFixed(1)}
              </Text>
              <View style={styles.btnRow}>
                {a.approvalStatus !== 'approved' ? (
                  <Button
                    title="Approve"
                    onPress={() => handleApproval(a._id, 'approved')}
                    style={{ flex: 1, marginRight: 8, paddingVertical: 8 }}
                  />
                ) : null}
                {a.approvalStatus !== 'rejected' ? (
                  <Button
                    title="Reject"
                    variant="danger"
                    onPress={() => handleApproval(a._id, 'rejected')}
                    style={{ flex: 1, paddingVertical: 8 }}
                  />
                ) : null}
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 3 },
  btnRow: { flexDirection: 'row', marginTop: 12 },
});
