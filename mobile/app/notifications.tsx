import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
} from '../components/UI';
import { Colors, Spacing, Typography } from '../constants/theme';
import { api, extractErrorMessage } from '../services/api';
import { NotificationItem } from '../types';

export default function NotificationsScreen() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/notifications');
      setItems(res.data.data.notifications || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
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
              loadNotifications();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        <Header
          title="Notifications"
          subtitle={`${unreadCount} unread`}
          showBack
          rightSlot={
            unreadCount > 0 ? (
              <Pressable onPress={markAllRead}>
                <Text style={styles.markAll}>Mark all read</Text>
              </Pressable>
            ) : undefined
          }
        />

        <ErrorBanner message={error} onRetry={loadNotifications} />

        {loading ? (
          <LoadingState message="Loading notifications..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon="notifications-off-outline"
            title="No notifications yet"
            subtitle="Booking updates, saree reminders, and payment confirmations will appear here."
          />
        ) : (
          items.map((item) => (
            <Card
              key={item._id}
              onPress={() => !item.isRead && markRead(item._id)}
              style={!item.isRead ? styles.unreadCard : undefined}
            >
              <View style={styles.rowTop}>
                <View style={styles.iconWrap}>
                  <Ionicons
                    name={item.isRead ? 'notifications-outline' : 'notifications'}
                    size={18}
                    color={Colors.primaryDark}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.title}>{item.title}</Text>
                    {!item.isRead ? <Badge label="New" tone="pink" /> : null}
                  </View>
                  <Text style={styles.body}>{item.body}</Text>
                  <Text style={styles.time}>
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>
                </View>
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
  markAll: { fontSize: 13, fontWeight: '700', color: Colors.primaryDark },
  unreadCard: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSoft,
  },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start' },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: Typography.serif,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  body: { fontSize: 13, color: Colors.textMuted, marginTop: 4, lineHeight: 19 },
  time: { fontSize: 11, color: Colors.textLight, marginTop: 6 },
});
