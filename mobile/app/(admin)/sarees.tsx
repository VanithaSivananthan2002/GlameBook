import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Button,
  Card,
  Chip,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  formatLKR,
  getStatusTone,
} from '../../components/UI';
import { SAREE_CATEGORIES, Spacing, Colors, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { Saree } from '../../types';

export default function AdminSareeInventoryScreen() {
  const [sarees, setSarees] = useState<Saree[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<(typeof SAREE_CATEGORIES)[number]>('Bridal Sarees');
  const [colour, setColour] = useState('Crimson Red');
  const [material, setMaterial] = useState('Pure Kanchipuram Silk');
  const [description, setDescription] = useState('');
  const [rentalPricePerDay, setRentalPricePerDay] = useState('6500');
  const [securityDeposit, setSecurityDeposit] = useState('15000');
  const [imageUrl, setImageUrl] = useState(
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80'
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadSarees = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/sarees');
      setSarees(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSarees();
  }, [loadSarees]);

  const handleAdd = async () => {
    if (!name.trim() || !description.trim()) {
      setError('Saree name and description are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.post('/sarees', {
        name: name.trim(),
        category,
        description: description.trim(),
        images: [{ url: imageUrl.trim() }],
        colour: colour.trim(),
        material: material.trim(),
        sizeOrLength: '6.2 meters',
        rentalPricePerDay: Number(rentalPricePerDay) || 5000,
        securityDeposit: Number(securityDeposit) || 10000,
      });
      setName('');
      setDescription('');
      Alert.alert('Added', 'Saree added to rental inventory.');
      loadSarees();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (sareeId: string, status: Saree['status']) => {
    try {
      await api.put(`/sarees/${sareeId}`, { status });
      loadSarees();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Header title="Saree Inventory" subtitle="Add sarees & manage availability" />
        <ErrorBanner message={error} onRetry={loadSarees} />

        <Card>
          <Text style={styles.sectionTitle}>Add New Saree</Text>
          <View style={styles.wrapRow}>
            {SAREE_CATEGORIES.map((cat) => (
              <View key={cat} style={{ marginBottom: 6 }}>
                <Chip label={cat} active={category === cat} onPress={() => setCategory(cat)} />
              </View>
            ))}
          </View>
          <Input label="Saree Name" value={name} onChangeText={setName} />
          <Input label="Colour" value={colour} onChangeText={setColour} />
          <Input label="Material" value={material} onChangeText={setMaterial} />
          <Input label="Description" value={description} onChangeText={setDescription} multiline />
          <Input
            label="Daily Rental Rate (LKR)"
            value={rentalPricePerDay}
            onChangeText={setRentalPricePerDay}
            keyboardType="numeric"
          />
          <Input
            label="Security Deposit (LKR)"
            value={securityDeposit}
            onChangeText={setSecurityDeposit}
            keyboardType="numeric"
          />
          <Input label="Image URL" value={imageUrl} onChangeText={setImageUrl} />
          <Button title="Add Saree to Inventory" onPress={handleAdd} loading={saving} />
        </Card>

        {loading ? (
          <LoadingState message="Loading saree inventory..." />
        ) : (
          sarees.map((s) => (
            <Card key={s._id}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>{s.name}</Text>
                <Badge label={s.status} tone={getStatusTone(s.status)} />
              </View>
              <Text style={styles.meta}>
                {s.sareeCode} · {s.category} · {s.colour}
              </Text>
              <Text style={styles.meta}>
                Rate: {formatLKR(s.rentalPricePerDay)}/day · Deposit: {formatLKR(s.securityDeposit)}
              </Text>
              <View style={styles.btnRow}>
                <Button
                  title="Available"
                  variant="secondary"
                  onPress={() => setStatus(s._id, 'available')}
                  style={{ flex: 1, marginRight: 6, paddingVertical: 7 }}
                />
                <Button
                  title="Maintenance"
                  variant="outline"
                  onPress={() => setStatus(s._id, 'maintenance')}
                  style={{ flex: 1, paddingVertical: 7 }}
                />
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
  sectionTitle: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text, flex: 1, marginRight: 8 },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 3 },
  btnRow: { flexDirection: 'row', marginTop: 10 },
});
