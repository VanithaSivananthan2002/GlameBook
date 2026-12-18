import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Chip,
  EmptyState,
  ErrorBanner,
  Header,
  LoadingState,
  Screen,
  SearchBar,
  formatLKR,
} from '../../../components/UI';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../constants/theme';
import { useAuth } from '../../../contexts/AuthContext';
import { api, extractErrorMessage } from '../../../services/api';
import { BeautyService } from '../../../types';

const FILTER_CATEGORIES = [
  { label: 'Saree Draping', value: 'Saree Draping' },
  { label: 'Saree Pleating & Ironing', value: 'Saree Pleating' },
  { label: 'Mehndi', value: 'Mehndi' },
  { label: 'Simple Makeup', value: 'Simple Makeup' },
  { label: 'Bridal Makeup', value: 'Bridal Makeup' },
] as const;

export default function ServiceCategoriesScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [services, setServices] = useState<BeautyService[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadServices = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/services');
      setServices(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((svc) => {
      const matchesFilter =
        selectedFilter === 'All' ||
        (selectedFilter === 'Home Visit' && svc.locationOptions.includes('home_visit')) ||
        (selectedFilter === 'Studio' && svc.locationOptions.includes('studio')) ||
        (selectedFilter === 'Bridal' &&
          (svc.category === 'Bridal Makeup' || svc.name.toLowerCase().includes('bridal'))) ||
        svc.category === selectedFilter;

      const matchesSearch =
        !q ||
        svc.name.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [services, selectedFilter, search]);

  const getLocationBadgeLabel = (svc: BeautyService) => {
    if (svc.category === 'Bridal Makeup') return 'Bridal Signature';
    if (
      svc.locationOptions.includes('studio') &&
      svc.locationOptions.includes('home_visit')
    ) {
      return 'Studio & Home Visit';
    }
    return svc.locationOptions.includes('home_visit') ? 'Home Visit Only' : 'Studio Only';
  };

  return (
    <Screen>
      <Header
        title="Beauty Services"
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
        placeholder="Search draping, mehndi, or makeup..."
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
        <Chip
          label={`All (${services.length})`}
          active={selectedFilter === 'All'}
          onPress={() => setSelectedFilter('All')}
        />
        <Chip
          label="Home Visit"
          active={selectedFilter === 'Home Visit'}
          onPress={() => setSelectedFilter('Home Visit')}
        />
        <Chip
          label="Studio"
          active={selectedFilter === 'Studio'}
          onPress={() => setSelectedFilter('Studio')}
        />
        <Chip
          label="Bridal"
          active={selectedFilter === 'Bridal'}
          onPress={() => setSelectedFilter('Bridal')}
        />
        {FILTER_CATEGORIES.map((cat) => (
          <Chip
            key={cat.label}
            label={cat.label}
            active={selectedFilter === cat.value}
            onPress={() => setSelectedFilter(cat.value)}
          />
        ))}
        <Chip
          label="Saree Renting"
          active={false}
          onPress={() => router.push('/(customer)/sarees')}
        />
      </ScrollView>

      <ErrorBanner message={error} onRetry={loadServices} />

      {loading ? (
        <LoadingState message="Loading services..." />
      ) : filteredServices.length === 0 ? (
        <EmptyState
          title="No matching beauty services"
          subtitle="Try clearing your search or selecting another filter."
        />
      ) : (
        filteredServices.map((svc) => (
          <Pressable
            key={svc._id}
            onPress={() => router.push(`/(customer)/services/${svc._id}`)}
            style={({ pressed }) => [styles.serviceCard, pressed && { opacity: 0.92 }]}
          >
            <View style={styles.imageWrap}>
              <Image source={{ uri: svc.imageUrl }} style={styles.image} />
              <View style={styles.overlayBadge}>
                <Text style={styles.overlayBadgeText}>{getLocationBadgeLabel(svc)}</Text>
              </View>
            </View>

            <View style={styles.cardBody}>
              <View style={styles.titleRow}>
                <Text style={styles.title} numberOfLines={1}>
                  {svc.name}
                </Text>
                <Text style={styles.price}>{formatLKR(svc.basePrice)}</Text>
              </View>
              <Text style={styles.subName}>
                {svc.category === 'Saree Pleating' ? 'Saree Pleating & Ironing' : svc.category}
              </Text>
              <Text style={styles.desc} numberOfLines={2}>
                {svc.description}
              </Text>

              <View style={styles.footerRow}>
                <View style={styles.metaRow}>
                  <Ionicons name="time-outline" size={14} color={Colors.textLight} />
                  <Text style={styles.metaText}>{svc.durationMinutes} mins</Text>
                </View>
                <Pressable
                  onPress={() => router.push(`/(customer)/services/${svc._id}`)}
                  style={styles.ctaPill}
                >
                  <Text style={styles.ctaPillText}>View Artists</Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        ))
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
  chips: { marginBottom: Spacing.md },
  serviceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  imageWrap: { position: 'relative' },
  image: {
    width: '100%',
    height: 168,
    backgroundColor: Colors.secondary,
  },
  overlayBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(20, 16, 14, 0.86)',
    borderWidth: 1,
    borderColor: '#4A3A2B',
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  overlayBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.primary },
  cardBody: { padding: Spacing.md },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: {
    fontFamily: Typography.serif,
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  price: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  subName: { fontSize: 12, fontWeight: '600', color: Colors.rose, marginTop: 2 },
  desc: { fontSize: 13, color: Colors.textMuted, marginTop: 6, lineHeight: 19 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaText: { fontSize: 12, color: Colors.textMuted, marginLeft: 5 },
  ctaPill: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  ctaPillText: { fontSize: 12, fontWeight: '700', color: Colors.buttonTextOnGold },
});
