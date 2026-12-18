import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import {
  Button,
  Card,
  ErrorBanner,
  Header,
  Input,
  ProfileAvatar,
  Screen,
} from '../components/UI';
import { Colors, Spacing, Typography } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL, api, extractErrorMessage } from '../services/api';
import { pickAndUploadProfileImage, removeProfileImage } from '../services/media';

export default function SettingsScreen() {
  const { user, refreshUser, logout } = useAuth();
  const router = useRouter();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || '');
  const [address, setAddress] = useState(user?.address || '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user?.notificationsEnabled ?? true
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChangePhoto = async () => {
    setError('');
    setUploadingPhoto(true);
    try {
      const url = await pickAndUploadProfileImage();
      if (url) {
        await refreshUser();
        Alert.alert('Updated', 'Your profile photo has been updated.');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setError('');
    setUploadingPhoto(true);
    try {
      await removeProfileImage();
      await refreshUser();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      await api.put('/auth/me', {
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        notificationsEnabled,
      });
      await refreshUser();
      Alert.alert('Saved', 'Your settings and profile have been updated.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <Screen>
      <Header title="Settings" subtitle="Account preferences & notifications" showBack />
      <ErrorBanner message={error} />

      <Card>
        <Text style={styles.sectionTitle}>Profile Picture</Text>
        <View style={styles.avatarRow}>
          <ProfileAvatar
            uri={user?.profileImage}
            name={user?.name}
            size={76}
            onPress={handleChangePhoto}
            uploading={uploadingPhoto}
          />
          <View style={styles.avatarActions}>
            <Button
              title={user?.profileImage ? 'Change Photo' : 'Add Profile Picture'}
              variant="secondary"
              icon="camera-outline"
              onPress={handleChangePhoto}
              loading={uploadingPhoto}
              style={{ paddingVertical: 10 }}
            />
            {user?.profileImage ? (
              <Button
                title="Remove Photo"
                variant="danger"
                onPress={handleRemovePhoto}
                disabled={uploadingPhoto}
                style={{ paddingVertical: 8, marginTop: 8 }}
              />
            ) : null}
          </View>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Profile Details</Text>
        <Input label="Full Name" value={name} onChangeText={setName} />
        <Input label="Phone Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Input label="City" value={city} onChangeText={setCity} />
        <Input label="Default Address" value={address} onChangeText={setAddress} multiline />
      </Card>

      <Card>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchTitle}>Push Notifications</Text>
            <Text style={styles.switchSubtitle}>
              Receive booking updates, saree return reminders, and payment alerts
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ true: Colors.primary, false: Colors.border }}
          />
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>App Information</Text>
        <Text style={styles.metaText}>Signed in as: {user?.email} ({user?.role})</Text>
        <Text style={styles.metaText}>API Endpoint: {API_BASE_URL}</Text>
      </Card>

      <Button title="Save Changes" onPress={handleSave} loading={saving} style={{ marginBottom: 12 }} />
      <Button title="Sign Out" onPress={handleLogout} variant="outline" />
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
  avatarRow: { flexDirection: 'row', alignItems: 'center' },
  avatarActions: { flex: 1, marginLeft: 16 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  switchSubtitle: { fontSize: 12, color: Colors.textMuted, marginTop: 3, paddingRight: 12 },
  metaText: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
});
