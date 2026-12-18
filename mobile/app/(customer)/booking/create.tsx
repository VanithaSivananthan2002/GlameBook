import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
  formatLKR,
} from '../../../components/UI';
import { Colors, Spacing, Typography } from '../../../constants/theme';
import { useAuth } from '../../../contexts/AuthContext';
import { api, extractErrorMessage } from '../../../services/api';
import { ArtistProfile, BeautyService } from '../../../types';

const TIME_SLOTS = ['07:00', '08:30', '10:00', '12:00', '14:00', '16:00', '18:00'];

export default function BookingCreateScreen() {
  const params = useLocalSearchParams<{
    serviceId?: string;
    artistId?: string;
    bridalPackageId?: string;
  }>();
  const { user } = useAuth();
  const router = useRouter();

  const [services, setServices] = useState<BeautyService[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState(params.serviceId || '');
  const [additionalServiceIds, setAdditionalServiceIds] = useState<string[]>([]);
  const [selectedArtistId, setSelectedArtistId] = useState(params.artistId || '');
  const [availableArtists, setAvailableArtists] = useState<ArtistProfile[]>([]);
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [startTime, setStartTime] = useState('10:00');
  const [locationType, setLocationType] = useState<'studio' | 'home_visit'>('home_visit');
  const [serviceAddress, setServiceAddress] = useState(user?.address || '');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/services')
      .then((res) => {
        const list: BeautyService[] = res.data.data || [];
        setServices(list);
        if (!selectedServiceId && list.length > 0) {
          setSelectedServiceId(list[0]._id);
        }
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [selectedServiceId]);

  useEffect(() => {
    if (!selectedServiceId || !/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) return;
    api
      .get('/artists', {
        params: {
          serviceId: selectedServiceId,
          date: bookingDate,
          startTime,
          locationType,
        },
      })
      .then((res) => setAvailableArtists(res.data.data || []))
      .catch(() => setAvailableArtists([]));
  }, [selectedServiceId, bookingDate, startTime, locationType]);

  const activeService = services.find((s) => s._id === selectedServiceId);
  const selectedAddOns = services.filter(
    (s) => s._id !== selectedServiceId && additionalServiceIds.includes(s._id)
  );
  const estimatedTotal =
    (activeService?.basePrice || 0) +
    selectedAddOns.reduce((sum, s) => sum + s.basePrice, 0);
  const estimatedDuration =
    (activeService?.durationMinutes || 0) +
    selectedAddOns.reduce((sum, s) => sum + s.durationMinutes, 0);

  const toggleAddOn = (svcId: string) => {
    setAdditionalServiceIds((prev) =>
      prev.includes(svcId) ? prev.filter((id) => id !== svcId) : [...prev, svcId]
    );
  };

  const handleSubmit = async () => {
    setError('');
    if (!selectedServiceId || !bookingDate || !serviceAddress.trim() || !customerName.trim()) {
      setError('Please complete all required booking details.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        serviceId: selectedServiceId,
        additionalServiceIds: selectedAddOns.map((s) => s._id),
        artistId: selectedArtistId || undefined,
        bridalPackageId: params.bridalPackageId || undefined,
        bookingDate,
        startTime,
        locationType,
        serviceAddress: serviceAddress.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        notes: notes.trim(),
      });

      const booking = res.data.data;
      router.replace({
        pathname: '/(customer)/booking/confirmation',
        params: { bookingId: booking._id },
      });
    } catch (err) {
      const msg = extractErrorMessage(err);
      setError(msg);
      Alert.alert('Booking Unavailable', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <Header
        title="Schedule Appointment"
        subtitle="Select date, time & location"
        showBack
      />
      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState message="Loading booking options..." />
      ) : (
        <>
          <Card>
            <Text style={styles.label}>1. Primary Beauty Service</Text>
            <View style={styles.wrapRow}>
              {services.map((svc) => (
                <View key={svc._id} style={{ marginBottom: 8 }}>
                  <Chip
                    label={`${svc.name} (${formatLKR(svc.basePrice)})`}
                    active={selectedServiceId === svc._id}
                    onPress={() => setSelectedServiceId(svc._id)}
                  />
                </View>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: Spacing.md }]}>
              Combine Extra Services (Optional)
            </Text>
            <View style={styles.wrapRow}>
              {services
                .filter((svc) => svc._id !== selectedServiceId)
                .map((svc) => (
                  <View key={svc._id} style={{ marginBottom: 8 }}>
                    <Chip
                      label={`+ ${svc.name} (${formatLKR(svc.basePrice)})`}
                      active={additionalServiceIds.includes(svc._id)}
                      onPress={() => toggleAddOn(svc._id)}
                    />
                  </View>
                ))}
            </View>

            <Text style={[styles.label, { marginTop: Spacing.md }]}>2. Service Location</Text>
            <View style={styles.wrapRow}>
              <Chip
                label="Home Visit"
                active={locationType === 'home_visit'}
                onPress={() => setLocationType('home_visit')}
              />
              <Chip
                label="Artist Studio"
                active={locationType === 'studio'}
                onPress={() => setLocationType('studio')}
              />
            </View>

            <Text style={[styles.label, { marginTop: Spacing.md }]}>3. Date & Time Slot</Text>
            <Input
              label="Appointment Date (YYYY-MM-DD)"
              placeholder="2027-06-15"
              value={bookingDate}
              onChangeText={setBookingDate}
            />
            <View style={styles.wrapRow}>
              {TIME_SLOTS.map((slot) => (
                <View key={slot} style={{ marginBottom: 8 }}>
                  <Chip
                    label={slot}
                    active={startTime === slot}
                    onPress={() => setStartTime(slot)}
                  />
                </View>
              ))}
            </View>
          </Card>

          <Card>
            <Text style={styles.label}>
              4. Matching Available Artists ({availableArtists.length})
            </Text>
            <View style={styles.wrapRow}>
              <View style={{ marginBottom: 8 }}>
                <Chip
                  label="Auto-match Any Available Artist"
                  active={!selectedArtistId}
                  onPress={() => setSelectedArtistId('')}
                />
              </View>
              {availableArtists.map((a) => (
                <View key={a._id} style={{ marginBottom: 8 }}>
                  <Chip
                    label={`${a.displayName} (★ ${a.ratingAverage.toFixed(1)})`}
                    active={selectedArtistId === a._id}
                    onPress={() => setSelectedArtistId(a._id)}
                  />
                </View>
              ))}
            </View>
            {availableArtists.length === 0 ? (
              <Text style={styles.warnText}>
                No artists are free at {startTime} on {bookingDate}. Try another slot or date.
              </Text>
            ) : null}
          </Card>

          <Card>
            <Text style={styles.label}>5. Customer Details</Text>
            <Input label="Customer Name" value={customerName} onChangeText={setCustomerName} />
            <Input
              label="Phone Number"
              value={customerPhone}
              onChangeText={setCustomerPhone}
              keyboardType="phone-pad"
            />
            <Input
              label={locationType === 'home_visit' ? 'Home Visit Address' : 'Preferred Studio / Notes'}
              value={serviceAddress}
              onChangeText={setServiceAddress}
              multiline
            />
            <Input
              label="Special Instructions (Optional)"
              placeholder="Skin tone, saree style, event time..."
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            {activeService ? (
              <Text style={styles.estimate}>
                Estimated Total: {formatLKR(estimatedTotal)} · Duration: {estimatedDuration} mins
              </Text>
            ) : null}

            <Button
              title="Submit Booking Request"
              onPress={handleSubmit}
              loading={submitting}
              style={{ marginTop: 12 }}
            />
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: Typography.serif,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap' },
  warnText: { fontSize: 12, color: Colors.warning, marginTop: 4 },
  estimate: { fontSize: 14, fontWeight: '700', color: Colors.primaryDark, marginTop: 6 },
});
