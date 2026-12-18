import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
  SearchBar,
  formatLKR,
} from '../../../components/UI';
import { Colors, Radius, SAREE_CATEGORIES, Shadows, Spacing, Typography } from '../../../constants/theme';
import { useAuth } from '../../../contexts/AuthContext';
import { api, extractErrorMessage } from '../../../services/api';
import { Saree } from '../../../types';

export default function SareeCollectionScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [sarees, setSarees] = useState<Saree[]>([]);
  const [category, setCategory] = useState('All Sarees');
  const [search, setSearch] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [appliedDates, setAppliedDates] = useState<{ start?: string; end?: string }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSarees = useCallback(async () => {
    setError('');
    try {
      const params: Record<string, string> = {};
      if (category !== 'All Sarees') params.category = category;
      if (search.trim()) params.search = search.trim();
      if (appliedDates.start && appliedDates.end) {
        params.startDate = appliedDates.start;
        params.returnDate = appliedDates.end;
      }
      const res = await api.get('/sarees', { params });
      setSarees(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [category, search, appliedDates]);

  useEffect(() => {
    loadSarees();
  }, [loadSarees]);

  const handleApplyDates = () => {
    if (!startDate.trim() || !returnDate.trim()) {
      setAppliedDates({});
      setShowDatePicker(false);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate.trim()) || !/^\d{4}-\d{2}-\d{2}$/.test(returnDate.trim())) {
      setError('Dates must be formatted as YYYY-MM-DD.');
      return;
    }
    setError('');
    setAppliedDates({ start: startDate.trim(), end: returnDate.trim() });
    setShowDatePicker(false);
  };

  return (
    <Screen>
      <Header
        title="Saree Collection"
        subtitle={`${user?.city || 'Colombo'}, Sri Lanka`}
        rightSlot={
          <Pressable onPress={() => router.push('/notifications')} style={styles.bellBtn}>
            <Ionicons name="notifications-outline" size={20} color={Colors.text} />
          </Pressable>
        }
      />

      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search colour, silk, or price..."
      />

      {/* Event Dates Filter Bar matching Stitch Saree Rental Collection */}
      <Card style={styles.dateBar}>
        <View style={styles.dateBarTop}>
          <View style={styles.dateIconWrap}>
            <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.dateLabel}>Event Dates</Text>
            <Text style={styles.dateVal}>
              {appliedDates.start && appliedDates.end
                ? `${appliedDates.start} → ${appliedDates.end}`
                : 'Select dates to filter availability'}
            </Text>
          </View>
          <Pressable
            onPress={() => setShowDatePicker((prev) => !prev)}
            style={styles.changePill}
          >
            <Text style={styles.changePillText}>{showDatePicker ? 'Close' : 'Change'}</Text>
          </Pressable>
        </View>

        {showDatePicker ? (
          <View style={{ marginTop: 12 }}>
            <Input
              label="Start Date (YYYY-MM-DD)"
              placeholder="2027-07-10"
              value={startDate}
              onChangeText={setStartDate}
            />
            <Input
              label="Return Date (YYYY-MM-DD)"
              placeholder="2027-07-12"
              value={returnDate}
              onChangeText={setReturnDate}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                title="Apply Dates"
                onPress={handleApplyDates}
                style={{ flex: 1, paddingVertical: 10 }}
              />
              <Button
                title="Clear"
                variant="secondary"
                onPress={() => {
                  setStartDate('');
                  setReturnDate('');
                  setAppliedDates({});
                  setShowDatePicker(false);
                }}
                style={{ flex: 1, paddingVertical: 10 }}
              />
            </View>
          </View>
        ) : null}
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
        <Chip
          label="All Sarees"
          active={category === 'All Sarees'}
          onPress={() => setCategory('All Sarees')}
        />
        {SAREE_CATEGORIES.map((cat) => (
          <Chip
            key={cat}
            label={cat.replace(' Sarees', '')}
            active={category === cat}
            onPress={() => setCategory(cat)}
          />
        ))}
      </ScrollView>

      <ErrorBanner message={error} onRetry={loadSarees} />

      {loading ? (
        <LoadingState message="Loading luxury saree collection..." />
      ) : sarees.length === 0 ? (
        <EmptyState
          icon="ribbon-outline"
          title="No sarees match your filters"
          subtitle="Try clearing your search or selecting different event dates."
        />
      ) : (
        <View style={styles.grid}>
          {sarees.map((saree) => (
            <Pressable
              key={saree._id}
              onPress={() => router.push(`/(customer)/sarees/${saree._id}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
            >
              <View style={styles.imageWrap}>
                <Image source={{ uri: saree.images?.[0]?.url }} style={styles.image} />
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        saree.status === 'available'
                          ? 'rgba(22, 51, 36, 0.92)'
                          : 'rgba(54, 39, 18, 0.92)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      {
                        color:
                          saree.status === 'available' ? Colors.success : Colors.warning,
                      },
                    ]}
                  >
                    {saree.status === 'available' ? 'Available' : 'Reserved'}
                  </Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                <Text style={styles.title} numberOfLines={2}>
                  {saree.name}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {saree.material} · {saree.colour}
                </Text>
                <Text style={styles.price}>{formatLKR(saree.rentalPricePerDay)} / day</Text>
                <Text style={styles.deposit}>
                  Deposit: {formatLKR(saree.securityDeposit)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBar: { padding: 12, marginBottom: Spacing.md },
  dateBarTop: { flexDirection: 'row', alignItems: 'center' },
  dateIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateLabel: { fontSize: 11, color: Colors.textLight },
  dateVal: { fontSize: 13, fontWeight: '700', color: Colors.text, marginTop: 1 },
  changePill: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  changePillText: { fontSize: 11, fontWeight: '700', color: Colors.primary },
  chips: { marginBottom: Spacing.md },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48.2%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  imageWrap: { position: 'relative' },
  image: { width: '100%', height: 155, backgroundColor: Colors.secondary },
  statusPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusPillText: { fontSize: 10, fontWeight: '700' },
  cardBody: { padding: 10 },
  title: {
    fontFamily: Typography.serif,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  meta: { fontSize: 11, color: Colors.textMuted, marginTop: 3 },
  price: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginTop: 6 },
  deposit: { fontSize: 10, color: Colors.textLight, marginTop: 2 },
});
