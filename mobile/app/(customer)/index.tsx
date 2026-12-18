import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Chip,
  ErrorBanner,
  LoadingState,
  ProfileAvatar,
  SearchBar,
  SectionTitle,
  formatLKR,
} from '../../components/UI';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { api, extractErrorMessage } from '../../services/api';
import { ArtistProfile, BeautyService, BridalPackage, Saree } from '../../types';

const SERVICE_WORK_IMAGES: Record<string, ImageSourcePropType> = {
  'Saree Draping': require('../../assets/services/saree-draping.jpg'),
  'Saree Pleating': require('../../assets/services/saree-ironing.jpg'),
  'Saree Ironing': require('../../assets/services/saree-ironing.jpg'),
  Mehndi: require('../../assets/services/mehndi.jpg'),
  'Simple Makeup': require('../../assets/services/simple-makeup.jpg'),
  'Bridal Makeup': require('../../assets/services/bridal-makeup.jpg'),
};

const SAREE_RENTING_THUMB = require('../../assets/sarees/royal-crimson-saree.jpg');

const SAREE_QUICK_CHIPS = ['All Sarees', 'Kanchipuram', 'Bridal', 'Silk'] as const;

export default function CustomerHomeScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [services, setServices] = useState<BeautyService[]>([]);
  const [artists, setArtists] = useState<ArtistProfile[]>([]);
  const [sarees, setSarees] = useState<Saree[]>([]);
  const [packages, setPackages] = useState<BridalPackage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [search, setSearch] = useState('');
  const [sareeFilter, setSareeFilter] = useState<string>('All Sarees');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [svcRes, artRes, sarRes, pkgRes, notifRes] = await Promise.all([
        api.get('/services'),
        api.get('/artists'),
        api.get('/sarees'),
        api.get('/packages'),
        api.get('/notifications').catch(() => ({ data: { data: { unreadCount: 0 } } })),
      ]);

      setServices(svcRes.data.data || []);
      setArtists(artRes.data.data || []);
      setSarees(sarRes.data.data || []);
      setPackages(pkgRes.data.data || []);
      setUnreadCount(notifRes.data.data?.unreadCount || 0);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const query = search.trim().toLowerCase();

  const filteredServices = useMemo(() => {
    if (!query) return services.slice(0, 6);
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(query) ||
        s.category.toLowerCase().includes(query)
    );
  }, [services, query]);

  const filteredArtists = useMemo(() => {
    if (!query) return artists.slice(0, 3);
    return artists.filter(
      (a) =>
        a.displayName.toLowerCase().includes(query) ||
        a.specialties.some((sp) => sp.toLowerCase().includes(query))
    );
  }, [artists, query]);

  const filteredSarees = useMemo(() => {
    return sarees.filter((s) => {
      const matchesChip =
        sareeFilter === 'All Sarees' ||
        s.category.toLowerCase().includes(sareeFilter.toLowerCase());
      const matchesQuery =
        !query ||
        s.name.toLowerCase().includes(query) ||
        s.colour.toLowerCase().includes(query) ||
        s.material.toLowerCase().includes(query);
      return matchesChip && matchesQuery;
    });
  }, [sarees, sareeFilter, query]);

  const startingPackagePrice = useMemo(() => {
    if (packages.length === 0) return 35000;
    const nets = packages.map((p) => Math.max(0, p.basePrice - p.discountAmount));
    return Math.min(...nets);
  }, [packages]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDashboard();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Top Bar matching Stitch Customer Home */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.push('/(customer)/profile')}
            style={styles.topUserRow}
          >
            <ProfileAvatar
              uri={user?.profileImage}
              name={user?.name}
              size={44}
            />
            <View style={{ marginLeft: 12 }}>
              <View style={styles.locationRow}>
                <Ionicons name="location-sharp" size={12} color={Colors.primary} />
                <Text style={styles.locationText}>{user?.city || 'Colombo'}, Sri Lanka</Text>
              </View>
              <Text style={styles.greeting}>
                Welcome, {user?.name?.split(' ')[0] || 'Beautiful'}
              </Text>
            </View>
          </Pressable>
          <Pressable onPress={() => router.push('/notifications')} style={styles.notifBtn}>
            <Ionicons name="notifications-outline" size={20} color={Colors.text} />
            {unreadCount > 0 ? (
              <View style={styles.notifDot}>
                <Text style={styles.notifDotText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search makeup, draping, or sarees..."
        />

        {/* Hero Bridal Package Banner */}
        <Pressable
          onPress={() => router.push('/(customer)/packages')}
          style={styles.heroCard}
        >
          <View style={styles.heroTextCol}>
            <Badge label="BRIDAL SUITES" tone="gold" />
            <Text style={styles.heroTitle}>Royal Bridal Packages</Text>
            <Text style={styles.heroSubtitle}>
              Saree rental, bridal makeup & draping from {formatLKR(startingPackagePrice)}
            </Text>
            <View style={styles.heroBtn}>
              <Text style={styles.heroBtnText}>Explore Packages</Text>
            </View>
          </View>
          <Image
            source={{
              uri:
                packages[0]?.imageUrl ||
                'https://images.unsplash.com/photo-1519741497674-611481863552?w=500&q=80',
            }}
            style={styles.heroImage}
          />
        </Pressable>

        <ErrorBanner message={error} onRetry={loadDashboard} />

        {loading ? (
          <LoadingState message="Curating GlamBook studio..." />
        ) : (
          <>
            {/* Beauty Services 3x2 Grid */}
            <SectionTitle
              title="Beauty Services"
              actionLabel="View all"
              onAction={() => router.push('/(customer)/services')}
            />
            <View style={styles.servicesGrid}>
              {filteredServices.map((svc) => {
                const workImage = SERVICE_WORK_IMAGES[svc.category] || { uri: svc.imageUrl };
                const tileTitle =
                  svc.category === 'Saree Pleating' || svc.name.includes('Pleating')
                    ? 'Pleating & Ironing'
                    : svc.category;
                return (
                  <Pressable
                    key={svc._id}
                    onPress={() => router.push(`/(customer)/services/${svc._id}`)}
                    style={({ pressed }) => [
                      styles.serviceTile,
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View style={styles.serviceThumbWrap}>
                      <Image source={workImage} style={styles.serviceThumbImage} />
                    </View>
                    <Text style={styles.serviceTileName} numberOfLines={2}>
                      {tileTitle}
                    </Text>
                    <Text style={styles.serviceTilePrice}>{formatLKR(svc.basePrice)}</Text>
                  </Pressable>
                );
              })}

              {!query || 'saree renting'.includes(query) ? (
                <Pressable
                  onPress={() => router.push('/(customer)/sarees')}
                  style={({ pressed }) => [
                    styles.serviceTile,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <View style={styles.serviceThumbWrap}>
                    <Image source={SAREE_RENTING_THUMB} style={styles.serviceThumbImage} />
                  </View>
                  <Text style={styles.serviceTileName} numberOfLines={2}>
                    Saree Renting
                  </Text>
                  <Text style={styles.serviceTilePrice}>
                    From{' '}
                    {formatLKR(
                      sarees.length > 0
                        ? Math.min(...sarees.map((s) => s.rentalPricePerDay))
                        : 3800
                    )}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Top Rated Artists */}
            <SectionTitle
              title="Top Rated Artists"
              actionLabel="See directory"
              onAction={() => router.push('/(customer)/artists')}
            />
            {filteredArtists.map((artist) => {
              const lowestPrice =
                artist.servicesOffered.length > 0
                  ? Math.min(...artist.servicesOffered.map((s) => s.customPrice))
                  : 4500;
              return (
                <Pressable
                  key={artist._id}
                  onPress={() => router.push(`/(customer)/artists/${artist._id}`)}
                  style={({ pressed }) => [
                    styles.artistCard,
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <Image
                    source={{
                      uri:
                        (typeof artist.userId === 'object' && artist.userId?.profileImage) ||
                        artist.portfolioImages?.[0]?.url ||
                        'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400',
                    }}
                    style={styles.artistAvatar}
                  />
                  <View style={styles.artistInfo}>
                    <View style={styles.artistTopRow}>
                      <Text style={styles.artistName} numberOfLines={1}>
                        {artist.displayName}
                      </Text>
                      <View style={styles.ratingPill}>
                        <Ionicons name="star" size={12} color={Colors.primary} />
                        <Text style={styles.ratingVal}>{artist.ratingAverage.toFixed(1)}</Text>
                      </View>
                    </View>
                    <Text style={styles.artistSpec} numberOfLines={1}>
                      {artist.specialties.slice(0, 2).join(' & ') || 'Bridal & Beauty Artist'}
                    </Text>
                    <View style={styles.artistBottomRow}>
                      <Text style={styles.artistLoc}>Studio & Home Visit</Text>
                      <Text style={styles.artistFrom}>From {formatLKR(lowestPrice)}</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}

            {/* Sarees for Rent + Quick Chips + 2-Col Grid */}
            <SectionTitle
              title="Sarees for Rent"
              actionLabel="Browse all"
              onAction={() => router.push('/(customer)/sarees')}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: Spacing.md }}
            >
              {SAREE_QUICK_CHIPS.map((chip) => (
                <Chip
                  key={chip}
                  label={chip}
                  active={sareeFilter === chip}
                  onPress={() => setSareeFilter(chip)}
                />
              ))}
            </ScrollView>

            <View style={styles.sareeGrid}>
              {filteredSarees.slice(0, 4).map((saree) => (
                <Pressable
                  key={saree._id}
                  onPress={() => router.push(`/(customer)/sarees/${saree._id}`)}
                  style={({ pressed }) => [
                    styles.sareeCard,
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <View style={styles.sareeImageWrap}>
                    <Image
                      source={{ uri: saree.images?.[0]?.url }}
                      style={styles.sareeImage}
                    />
                    <View
                      style={[
                        styles.sareeBadge,
                        {
                          backgroundColor:
                            saree.status === 'available'
                              ? 'rgba(22, 51, 36, 0.9)'
                              : 'rgba(54, 39, 18, 0.9)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sareeBadgeText,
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
                  <View style={styles.sareeBody}>
                    <Text style={styles.sareeTitle} numberOfLines={2}>
                      {saree.name}
                    </Text>
                    <Text style={styles.sareeSub} numberOfLines={1}>
                      {saree.material} · {saree.colour}
                    </Text>
                    <Text style={styles.sareePrice}>
                      {formatLKR(saree.rentalPricePerDay)} / day
                    </Text>
                    <Text style={styles.sareeDeposit}>
                      Deposit: {formatLKR(saree.securityDeposit)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>

            {/* Bottom Bridal Mehndi / Custom Booking Banner */}
            <Pressable
              onPress={() => router.push('/(customer)/booking/create')}
              style={styles.bottomCallout}
            >
              <View style={styles.calloutIconWrap}>
                <Ionicons name="flower-outline" size={24} color={Colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.calloutTitle}>Book Custom Appointment</Text>
                <Text style={styles.calloutSub}>
                  Organic henna, draping, or bridal beauty at your home or studio.
                </Text>
                <View style={styles.calloutCta}>
                  <Text style={styles.calloutCtaText}>Book Service</Text>
                </View>
              </View>
            </Pressable>
          </>
        )}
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
  topUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  locationText: { fontSize: 11, fontWeight: '600', color: Colors.textMuted, marginLeft: 4 },
  greeting: {
    fontFamily: Typography.serif,
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.rose,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notifDotText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  heroCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#4A3A2B',
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  heroTextCol: { flex: 1, padding: Spacing.md, justifyContent: 'space-between' },
  heroTitle: {
    fontFamily: Typography.serif,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 8,
  },
  heroSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 5,
    lineHeight: 17,
  },
  heroBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 12,
  },
  heroBtnText: { fontSize: 12, fontWeight: '700', color: Colors.buttonTextOnGold },
  heroImage: { width: 112, height: '100%', minHeight: 155, backgroundColor: Colors.secondary },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  serviceTile: {
    width: '31.5%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  serviceThumbWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.accentSoft,
    overflow: 'hidden',
    marginBottom: 8,
  },
  serviceThumbImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  serviceTileName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    minHeight: 32,
  },
  serviceTilePrice: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 2,
  },
  artistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    marginBottom: 10,
    ...Shadows.card,
  },
  artistAvatar: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: Colors.secondary,
  },
  artistInfo: { flex: 1, marginLeft: 12 },
  artistTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  artistName: {
    fontFamily: Typography.serif,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  ratingPill: { flexDirection: 'row', alignItems: 'center' },
  ratingVal: { fontSize: 12, fontWeight: '700', color: Colors.primary, marginLeft: 3 },
  artistSpec: { fontSize: 12, color: Colors.textMuted, marginTop: 3 },
  artistBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  artistLoc: { fontSize: 11, color: Colors.textLight },
  artistFrom: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  sareeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sareeCard: {
    width: '48.2%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  sareeImageWrap: { position: 'relative' },
  sareeImage: { width: '100%', height: 145, backgroundColor: Colors.secondary },
  sareeBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  sareeBadgeText: { fontSize: 10, fontWeight: '700' },
  sareeBody: { padding: 10 },
  sareeTitle: {
    fontFamily: Typography.serif,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  sareeSub: { fontSize: 11, color: Colors.textMuted, marginTop: 3 },
  sareePrice: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginTop: 6 },
  sareeDeposit: { fontSize: 10, color: Colors.textLight, marginTop: 2 },
  bottomCallout: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginTop: 4,
  },
  calloutIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: Colors.roseSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calloutTitle: { fontFamily: Typography.serif, fontSize: 15, fontWeight: '700', color: Colors.text },
  calloutSub: { fontSize: 12, color: Colors.textMuted, marginTop: 3, lineHeight: 17 },
  calloutCta: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 8,
  },
  calloutCtaText: { fontSize: 11, fontWeight: '700', color: Colors.buttonTextOnGold },
});
