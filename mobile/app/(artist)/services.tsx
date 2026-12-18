import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import {
  Button,
  Card,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
  formatLKR,
} from '../../components/UI';
import { Colors, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { ArtistProfile, BeautyService } from '../../types';

interface SelectedConfig {
  enabled: boolean;
  customPrice: string;
  durationMinutes: number;
  studioAvailable: boolean;
  homeVisitAvailable: boolean;
}

export default function ArtistServiceManagementScreen() {
  const [allServices, setAllServices] = useState<BeautyService[]>([]);
  const [configs, setConfigs] = useState<Record<string, SelectedConfig>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [svcRes, profRes] = await Promise.all([
        api.get('/services'),
        api.get('/artists/me/profile'),
      ]);
      const services: BeautyService[] = svcRes.data.data || [];
      const artist: ArtistProfile = profRes.data.data.artist;

      const map: Record<string, SelectedConfig> = {};
      for (const svc of services) {
        const existing = artist.servicesOffered.find(
          (item) => (typeof item.serviceId === 'string' ? item.serviceId : item.serviceId._id) === svc._id
        );
        map[svc._id] = {
          enabled: Boolean(existing),
          customPrice: String(existing ? existing.customPrice : svc.basePrice),
          durationMinutes: existing ? existing.durationMinutes : svc.durationMinutes,
          studioAvailable: existing ? existing.studioAvailable : true,
          homeVisitAvailable: existing ? existing.homeVisitAvailable : true,
        };
      }
      setAllServices(services);
      setConfigs(map);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      const servicesOffered = Object.entries(configs)
        .filter(([, cfg]) => cfg.enabled)
        .map(([serviceId, cfg]) => ({
          serviceId,
          customPrice: Math.max(0, Number(cfg.customPrice) || 0),
          durationMinutes: cfg.durationMinutes,
          studioAvailable: cfg.studioAvailable,
          homeVisitAvailable: cfg.homeVisitAvailable,
        }));

      await api.put('/artists/me/profile', { servicesOffered });
      Alert.alert('Saved', 'Your offered beauty services and rates have been updated.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Header
        title="Service Management"
        subtitle="Select services & set your rates"
        showBack
      />
      <ErrorBanner message={error} onRetry={loadData} />

      {loading ? (
        <LoadingState message="Loading service catalog..." />
      ) : (
        <>
          {allServices.map((svc) => {
            const cfg = configs[svc._id];
            if (!cfg) return null;
            return (
              <Card key={svc._id}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.title}>{svc.name}</Text>
                    <Text style={styles.muted}>
                      {svc.category} · Base: {formatLKR(svc.basePrice)} · {svc.durationMinutes} mins
                    </Text>
                  </View>
                  <Switch
                    value={cfg.enabled}
                    onValueChange={(val) =>
                      setConfigs((prev) => ({
                        ...prev,
                        [svc._id]: { ...prev[svc._id], enabled: val },
                      }))
                    }
                    trackColor={{ true: Colors.primary, false: Colors.border }}
                  />
                </View>

                {cfg.enabled ? (
                  <View style={{ marginTop: 12 }}>
                    <Input
                      label="Your Custom Price (LKR)"
                      keyboardType="numeric"
                      value={cfg.customPrice}
                      onChangeText={(val) =>
                        setConfigs((prev) => ({
                          ...prev,
                          [svc._id]: { ...prev[svc._id], customPrice: val },
                        }))
                      }
                    />
                    <View style={styles.rowBetween}>
                      <Text style={styles.subOpt}>Studio Visits</Text>
                      <Switch
                        value={cfg.studioAvailable}
                        onValueChange={(val) =>
                          setConfigs((prev) => ({
                            ...prev,
                            [svc._id]: { ...prev[svc._id], studioAvailable: val },
                          }))
                        }
                        trackColor={{ true: Colors.primary, false: Colors.border }}
                      />
                    </View>
                    <View style={[styles.rowBetween, { marginTop: 8 }]}>
                      <Text style={styles.subOpt}>Home Visits</Text>
                      <Switch
                        value={cfg.homeVisitAvailable}
                        onValueChange={(val) =>
                          setConfigs((prev) => ({
                            ...prev,
                            [svc._id]: { ...prev[svc._id], homeVisitAvailable: val },
                          }))
                        }
                        trackColor={{ true: Colors.primary, false: Colors.border }}
                      />
                    </View>
                  </View>
                ) : null}
              </Card>
            );
          })}

          <Button title="Save Service Selection" onPress={handleSave} loading={saving} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text },
  muted: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  subOpt: { fontSize: 13, fontWeight: '600', color: Colors.text },
});
