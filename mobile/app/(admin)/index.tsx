import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  Card,
  ErrorBanner,
  LoadingState,
  SectionTitle,
  formatLKR,
} from '../../components/UI';
import { Colors, Radius, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { api, extractErrorMessage } from '../../services/api';

interface AdminStats {
  users: { totalCustomers: number; totalArtists: number; pendingArtists: number };
  catalog: { totalServices: number; totalSarees: number };
  bookings: { totalBookings: number; pendingBookings: number; completedBookings: number };
  rentals: { totalRentals: number; activeRentals: number; overdueRentals: number };
  finance: {
    totalRevenue: number;
    serviceIncome: number;
    rentalIncome: number;
    depositsCollected: number;
    totalRefunds: number;
  };
}

export default function AdminDashboardScreen() {
  const { logout } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
      setStats(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const runReminders = async () => {
    try {
      const res = await api.post('/admin/reminders/run');
      const d = res.data.data;
      Alert.alert(
        'Reminders Dispatched',
        `Booking reminders: ${d.bookingReminders}\nReturn reminders: ${d.returnReminders}\nOverdue alerts: ${d.overdueAlerts}`
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const modules = [
    { icon: 'person-outline' as const, label: 'Customers', route: '/(admin)/customers' },
    { icon: 'people-outline' as const, label: 'Artists', route: '/(admin)/artists' },
    { icon: 'sparkles-outline' as const, label: 'Services', route: '/(admin)/services' },
    { icon: 'ribbon-outline' as const, label: 'Saree Inventory', route: '/(admin)/sarees' },
    { icon: 'bag-check-outline' as const, label: 'Rentals', route: '/(admin)/rentals' },
    { icon: 'calendar-outline' as const, label: 'Bookings', route: '/(admin)/bookings' },
    { icon: 'card-outline' as const, label: 'Payments', route: '/(admin)/payments' },
    { icon: 'bar-chart-outline' as const, label: 'Reports', route: '/(admin)/reports' },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadStats();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.greeting}>GlamBook Admin</Text>
            <Text style={styles.sub}>Operations, Approvals & Revenue</Text>
          </View>
          <Pressable onPress={() => router.push('/notifications')} style={styles.notifBtn}>
            <Ionicons name="notifications-outline" size={22} color={Colors.text} />
          </Pressable>
        </View>

        <ErrorBanner message={error} onRetry={loadStats} />

        {loading ? (
          <LoadingState message="Loading admin analytics..." />
        ) : stats ? (
          <>
            <Card style={styles.revCard}>
              <Text style={styles.revLabel}>Verified Total Revenue</Text>
              <Text style={styles.revValue}>{formatLKR(stats.finance.totalRevenue)}</Text>
              <Text style={styles.revSub}>
                Services: {formatLKR(stats.finance.serviceIncome)} · Rentals:{' '}
                {formatLKR(stats.finance.rentalIncome)}
              </Text>
            </Card>

            <View style={styles.kpiGrid}>
              <Card style={styles.kpiBox} onPress={() => router.push('/(admin)/artists')}>
                <Text style={styles.kpiVal}>{stats.users.pendingArtists}</Text>
                <Text style={styles.kpiLabel}>Pending Artists</Text>
              </Card>
              <Card style={styles.kpiBox} onPress={() => router.push('/(admin)/bookings')}>
                <Text style={styles.kpiVal}>{stats.bookings.pendingBookings}</Text>
                <Text style={styles.kpiLabel}>Pending Bookings</Text>
              </Card>
              <Card style={styles.kpiBox} onPress={() => router.push('/(admin)/rentals')}>
                <Text style={styles.kpiVal}>{stats.rentals.activeRentals}</Text>
                <Text style={styles.kpiLabel}>Active Rentals</Text>
              </Card>
              <Card style={styles.kpiBox} onPress={() => router.push('/(admin)/rentals')}>
                <Text style={[styles.kpiVal, { color: Colors.danger }]}>
                  {stats.rentals.overdueRentals}
                </Text>
                <Text style={styles.kpiLabel}>Overdue Returns</Text>
              </Card>
            </View>

            <SectionTitle title="Management Modules" />
            <View style={styles.grid}>
              {modules.map((m) => (
                <Pressable
                  key={m.label}
                  onPress={() => router.push(m.route as never)}
                  style={styles.tile}
                >
                  <Ionicons name={m.icon} size={22} color={Colors.primaryDark} />
                  <Text style={styles.tileText}>{m.label}</Text>
                </Pressable>
              ))}
            </View>

            <Button
              title="Run Appointment & Return Reminders"
              variant="secondary"
              icon="notifications-outline"
              onPress={runReminders}
              style={{ marginBottom: 10 }}
            />
            <Button title="Sign Out" variant="outline" onPress={handleLogout} />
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
  sub: { fontSize: 13, color: Colors.textMuted },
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
  revCard: { backgroundColor: Colors.secondary, borderColor: Colors.accent, alignItems: 'center' },
  revLabel: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  revValue: { fontFamily: Typography.serif, fontSize: 28, fontWeight: '700', color: Colors.primaryDark, marginTop: 4 },
  revSub: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  kpiBox: { width: '48%', alignItems: 'center', paddingVertical: 14 },
  kpiVal: { fontFamily: Typography.serif, fontSize: 22, fontWeight: '700', color: Colors.primaryDark },
  kpiLabel: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  tileText: { fontSize: 13, fontWeight: '700', color: Colors.text, marginTop: 6 },
});
