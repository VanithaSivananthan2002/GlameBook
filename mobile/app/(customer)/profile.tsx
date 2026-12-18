import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Header,
  ProfileAvatar,
  Screen,
} from '../../components/UI';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { pickAndUploadProfileImage } from '../../services/media';

export default function CustomerProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const router = useRouter();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');

  const handleChangePhoto = async () => {
    setError('');
    setUploadingPhoto(true);
    try {
      const url = await pickAndUploadProfileImage();
      if (url) {
        await refreshUser();
        Alert.alert('Updated', 'Your profile picture has been updated.');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const menuItems = [
    {
      icon: 'calendar-outline' as const,
      label: 'My Service Bookings',
      onPress: () => router.push('/(customer)/bookings'),
    },
    {
      icon: 'ribbon-outline' as const,
      label: 'My Saree Rentals',
      onPress: () => router.push('/(customer)/rentals'),
    },
    {
      icon: 'sparkles-outline' as const,
      label: 'Bridal Packages',
      onPress: () => router.push('/(customer)/packages'),
    },
    {
      icon: 'notifications-outline' as const,
      label: 'Notifications',
      onPress: () => router.push('/notifications'),
    },
    {
      icon: 'settings-outline' as const,
      label: 'Account Settings & Edit Profile',
      onPress: () => router.push('/settings'),
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <Screen>
      <Header title="My Profile" subtitle="Manage your account & bookings" />
      <ErrorBanner message={error} />

      <Card>
        <View style={styles.profileRow}>
          <ProfileAvatar
            uri={user?.profileImage}
            name={user?.name}
            size={72}
            onPress={handleChangePhoto}
            uploading={uploadingPhoto}
          />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={styles.email}>{user?.email}</Text>
            <Text style={styles.phone}>{user?.phone}</Text>
            <View style={styles.badgeRow}>
              <Badge label={user?.role || 'customer'} tone="pink" />
              <Pressable onPress={handleChangePhoto} disabled={uploadingPhoto}>
                <Text style={styles.changePhotoText}>
                  {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Card>

      <Card>
        {menuItems.map((item, idx) => (
          <Pressable
            key={item.label}
            onPress={item.onPress}
            style={[
              styles.menuRow,
              idx < menuItems.length - 1 ? styles.menuBorder : null,
            ]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name={item.icon} size={20} color={Colors.primaryDark} />
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </Pressable>
        ))}
      </Card>

      <Button title="Sign Out" onPress={handleLogout} variant="outline" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  name: {
    fontFamily: Typography.serif,
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text,
  },
  email: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  phone: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  changePhotoText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center' },
  menuLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    marginLeft: 12,
  },
});
