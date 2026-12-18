import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Card,
  ErrorBanner,
  LoadingState,
  SectionTitle,
  formatLKR,
  getStatusTone,
} from '../../components/UI';
import { Colors, Radius, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { api, extractErrorMessage } from '../../services/api';
import { ArtistProfile } from '../../types';

interface ArtistStats {
  pendingRequestsCount: number;
  upcomingCount: number;
  totalCompletedBookings: number;
  totalEarnings: number;
  ratingAverage: number;
  reviewCount: number;
}

export default function ArtistDashboardScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [artist, setArtist] = useState<ArtistProfile | null>(null);
  const [stats, setStats] = useState<ArtistStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadProfile = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/artists/me/profile');
      setArtist(res.data.data.artist);
      setStats(res.data.data.stats);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const actions = [
    { icon: 'sparkles-outline' as const, label: 'My Services', route: '/(artist)/services' },
    { icon: 'images-outline' as const, label: 'Portfolio', route: '/(artist)/portfolio' },
    { icon: 'time-outline' as const, label: 'Availability', route: '/(artist)/availability' },
    { icon: 'cash-outline' as const, label: 'Earnings', route: '/(artist)/earnings' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadProfile();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.greeting}>Artist Studio</Text>
            <Text style={styles.sub}>{artist?.displayName || user?.name}</Text>
          </View>
          <Pressable onPress={() => router.push('/notifications')} style={styles.notifBtn}>
            <Ionicons name="notifications-outline" size={22} color={Colors.text} />
          </Pressable>
        </View>

        <ErrorBanner message={error} onRetry={loadProfile} />

        {loading ? (
          <LoadingState message="Loading artist dashboard..." />
        ) : artist && stats ? (
          <>
            <Card style={styles.statusCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardLabel}>Approval Status</Text>
                <Badge
                  label={artist.approvalStatus}
                  tone={getStatusTone(artist.approvalStatus)}
                />
              </View>
              {artist.approvalStatus === 'pending' ? (
                <Text style={styles.muted}>
                  Your profile is under Admin review. Configure your services, rates, and portfolio while you wait!
                </Text>
              ) : artist.approvalStatus === 'rejected' ? (
                <Text style={[styles.muted, { color: Colors.danger }]}>
                  Application note: {artist.rejectionReason || 'Please update your profile details.'}
                </Text>
              ) : (
                <Text style={styles.muted}>
                  You are live on GlamBook and receiving matching booking requests.
                </Text>
              )}
            </Card>

            <View style={styles.statsGrid}>
              <Card style={styles.statBox} onPress={() => router.push('/(artist)/requests')}>
                <Text style={styles.statVal}>{stats.pendingRequestsCount}</Text>
                <Text style={styles.statLabel}>Pending Requests</Text>
              </Card>
              <Card style={styles.statBox} onPress={() => router.push('/(artist)/requests')}>
                <Text style={styles.statVal}>{stats.upcomingCount}</Text>
                <Text style={styles.statLabel}>Upcoming</Text>
              </Card>
              <Card style={styles.statBox} onPress={() => router.push('/(artist)/earnings')}>
                <Text style={styles.statVal}>{stats.totalCompletedBookings}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </Card>
              <Card style={styles.statBox} onPress={() => router.push('/(artist)/earnings')}>
                <Text style={styles.statValGold}>{formatLKR(stats.totalEarnings)}</Text>
                <Text style={styles.statLabel}>Total Earnings</Text>
              </Card>
            </View>

            <SectionTitle title="Studio Management" />
            <View style={styles.actionGrid}>
              {actions.map((item) => (
                <Pressable
                  key={item.label}
                  onPress={() => router.push(item.route as never)}
                  style={styles.actionTile}
                >
                  <Ionicons name={item.icon} size={24} color={Colors.primaryDark} />
                  <Text style={styles.actionLabel}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  greeting: { fontFamily: Typography.serif, fontSize: 24, fontWeight: '700', color: Colors.text },
  sub: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCard: { backgroundColor: Colors.secondary, borderColor: Colors.accent },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text },
  muted: { fontSize: 13, color: Colors.textMuted, marginTop: 8, lineHeight: 19 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statBox: { width: '48%', alignItems: 'center', paddingVertical: 18 },
  statVal: { fontFamily: Typography.serif, fontSize: 24, fontWeight: '700', color: Colors.primaryDark },
  statValGold: { fontFamily: Typography.serif, fontSize: 18, fontWeight: '700', color: Colors.accent },
  statLabel: { fontSize: 12, color: Colors.textMuted, marginTop: 4 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  actionTile: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  actionLabel: { fontSize: 14, fontWeight: '700', color: Colors.text, marginTop: 8 },
});
