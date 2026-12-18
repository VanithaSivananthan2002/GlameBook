import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  Chip,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
  formatLKR,
} from '../../components/UI';
import { Colors, SERVICE_CATEGORIES, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { BeautyService } from '../../types';

export default function AdminServiceManagementScreen() {
  const [services, setServices] = useState<BeautyService[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<(typeof SERVICE_CATEGORIES)[number]>('Saree Draping');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('4500');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [imageUrl, setImageUrl] = useState(
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80'
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadServices = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/services', { params: { activeOnly: 'false' } });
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

  const handleCreate = async () => {
    if (!name.trim() || !description.trim()) {
      setError('Service name and description are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.post('/services', {
        name: name.trim(),
        category,
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        basePrice: Number(basePrice) || 0,
        durationMinutes: Number(durationMinutes) || 60,
        locationOptions: ['studio', 'home_visit'],
      });
      setName('');
      setDescription('');
      Alert.alert('Created', 'Beauty service added.');
      loadServices();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/services/${id}`);
      loadServices();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Screen>
      <Header title="Service Management" showBack />
      <ErrorBanner message={error} onRetry={loadServices} />

      <Card>
        <Text style={styles.sectionTitle}>Add Beauty Service</Text>
        <View style={styles.wrapRow}>
          {SERVICE_CATEGORIES.map((cat) => (
            <View key={cat} style={{ marginBottom: 6 }}>
              <Chip label={cat} active={category === cat} onPress={() => setCategory(cat)} />
            </View>
          ))}
        </View>
        <Input label="Service Name" value={name} onChangeText={setName} />
        <Input label="Description" value={description} onChangeText={setDescription} multiline />
        <Input label="Base Price (LKR)" value={basePrice} onChangeText={setBasePrice} keyboardType="numeric" />
        <Input label="Duration (Minutes)" value={durationMinutes} onChangeText={setDurationMinutes} keyboardType="numeric" />
        <Input label="Image URL" value={imageUrl} onChangeText={setImageUrl} />
        <Button title="Add Service" onPress={handleCreate} loading={saving} />
      </Card>

      {loading ? (
        <LoadingState message="Loading services..." />
      ) : (
        services.map((svc) => (
          <Card key={svc._id}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{svc.name}</Text>
              <Badge label={svc.category} tone="pink" />
            </View>
            <Text style={styles.meta}>
              {formatLKR(svc.basePrice)} · {svc.durationMinutes} mins
            </Text>
            <Button
              title="Delete Service"
              variant="danger"
              onPress={() => handleDelete(svc._id)}
              style={{ marginTop: 10, paddingVertical: 8 }}
            />
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text, flex: 1, marginRight: 8 },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
});
