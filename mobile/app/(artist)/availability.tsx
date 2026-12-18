import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
} from '../../components/UI';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { WorkingHour } from '../../types';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ArtistAvailabilityScreen() {
  const [workingHours, setWorkingHours] = useState<WorkingHour[]>([]);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadAvailability = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/artists/me/profile');
      setWorkingHours(res.data.data.artist.workingHours || []);
      setBlockedDates(res.data.data.artist.blockedDates || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  const addBlockedDate = () => {
    const val = newBlockedDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      setError('Date must be in YYYY-MM-DD format.');
      return;
    }
    if (!blockedDates.includes(val)) {
      setBlockedDates((prev) => [...prev, val].sort());
    }
    setNewBlockedDate('');
    setError('');
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      await api.put('/artists/me/profile', { workingHours, blockedDates });
      Alert.alert('Saved', 'Your working hours and blocked dates have been updated.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Header
        title="Availability Calendar"
        subtitle="Manage weekly working hours & days off"
      />
      <ErrorBanner message={error} onRetry={loadAvailability} />

      {loading ? (
        <LoadingState message="Loading schedule..." />
      ) : (
        <>
          <Card>
            <Text style={styles.sectionTitle}>Weekly Working Hours</Text>
            {workingHours.map((wh, index) => (
              <View key={wh.day} style={styles.dayBlock}>
                <View style={styles.rowBetween}>
                  <Text style={styles.dayName}>{DAY_NAMES[wh.day]}</Text>
                  <Switch
                    value={wh.isWorking}
                    onValueChange={(val) =>
                      setWorkingHours((prev) =>
                        prev.map((item, i) => (i === index ? { ...item, isWorking: val } : item))
                      )
                    }
                    trackColor={{ true: Colors.primary, false: Colors.border }}
                  />
                </View>
                {wh.isWorking ? (
                  <View style={styles.timeRow}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Input
                        label="Start"
                        value={wh.startTime}
                        onChangeText={(t) =>
                          setWorkingHours((prev) =>
                            prev.map((item, i) => (i === index ? { ...item, startTime: t } : item))
                          )
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Input
                        label="End"
                        value={wh.endTime}
                        onChangeText={(t) =>
                          setWorkingHours((prev) =>
                            prev.map((item, i) => (i === index ? { ...item, endTime: t } : item))
                          )
                        }
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            ))}
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Blocked Unavailable Dates</Text>
            <Input
              label="Block a Date (YYYY-MM-DD)"
              placeholder="2027-06-20"
              value={newBlockedDate}
              onChangeText={setNewBlockedDate}
            />
            <Button title="Add Blocked Date" variant="secondary" onPress={addBlockedDate} />

            <View style={styles.chipsWrap}>
              {blockedDates.map((d) => (
                <View key={d} style={{ marginTop: 8 }}>
                  <Chip
                    label={`${d}  ✕`}
                    active
                    onPress={() => setBlockedDates((prev) => prev.filter((x) => x !== d))}
                  />
                </View>
              ))}
            </View>
          </Card>

          <Button title="Save Availability" onPress={handleSave} loading={saving} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontFamily: Typography.serif,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  dayBlock: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: 8,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dayName: { fontSize: 15, fontWeight: '700', color: Colors.text },
  timeRow: { flexDirection: 'row', marginTop: 8 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
});
