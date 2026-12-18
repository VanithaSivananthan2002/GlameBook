import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  Button,
  Card,
  ErrorBanner,
  Header,
  Input,
  ProfileAvatar,
  Screen,
} from '../../components/UI';
import { Colors, Typography } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { api, extractErrorMessage } from '../../services/api';
import { pickAndUploadProfileImage } from '../../services/media';

export default function ArtistProfileManagementScreen() {
  const { user, artistProfile, logout, refreshUser } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState(artistProfile?.displayName || '');
  const [bio, setBio] = useState(artistProfile?.bio || '');
  const [experienceYears, setExperienceYears] = useState(
    String(artistProfile?.experienceYears ?? 1)
  );
  const [studioAddress, setStudioAddress] = useState(artistProfile?.studioAddress || '');
  const [city, setCity] = useState(artistProfile?.city || 'Colombo');
  const [specialtiesText, setSpecialtiesText] = useState(
    (artistProfile?.specialties || []).join(', ')
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (artistProfile) {
      setDisplayName(artistProfile.displayName);
      setBio(artistProfile.bio);
      setExperienceYears(String(artistProfile.experienceYears));
      setStudioAddress(artistProfile.studioAddress);
      setCity(artistProfile.city);
      setSpecialtiesText(artistProfile.specialties.join(', '));
    }
  }, [artistProfile]);

  const handleChangePhoto = async () => {
    setError('');
    setUploadingPhoto(true);
    try {
      const url = await pickAndUploadProfileImage();
      if (url) {
        await refreshUser();
        Alert.alert('Updated', 'Your artist profile picture has been updated.');
      }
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
      await api.put('/artists/me/profile', {
        displayName: displayName.trim(),
        bio: bio.trim(),
        experienceYears: Number(experienceYears) || 1,
        studioAddress: studioAddress.trim(),
        city: city.trim(),
        specialties: specialtiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      await refreshUser();
      Alert.alert('Saved', 'Artist profile updated.');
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
      <Header title="Artist Profile" subtitle="Studio info & bio" />
      <ErrorBanner message={error} />

      <Card>
        <Text style={styles.section}>Artist Profile Picture</Text>
        <View style={styles.avatarRow}>
          <ProfileAvatar
            uri={user?.profileImage}
            name={artistProfile?.displayName || user?.name}
            size={74}
            onPress={handleChangePhoto}
            uploading={uploadingPhoto}
          />
          <View style={styles.avatarActions}>
            <Button
              title={user?.profileImage ? 'Change Profile Photo' : 'Add Profile Picture'}
              variant="secondary"
              icon="camera-outline"
              onPress={handleChangePhoto}
              loading={uploadingPhoto}
              style={{ paddingVertical: 10 }}
            />
          </View>
        </View>
      </Card>

      <Card>
        <Text style={styles.section}>Studio Profile</Text>
        <Input label="Studio / Brand Name" value={displayName} onChangeText={setDisplayName} />
        <Input label="City" value={city} onChangeText={setCity} />
        <Input label="Studio Address" value={studioAddress} onChangeText={setStudioAddress} />
        <Input
          label="Years of Experience"
          value={experienceYears}
          onChangeText={setExperienceYears}
          keyboardType="numeric"
        />
        <Input
          label="Specialties (comma-separated)"
          value={specialtiesText}
          onChangeText={setSpecialtiesText}
        />
        <Input label="Bio" value={bio} onChangeText={setBio} multiline />
        <Button title="Save Profile" onPress={handleSave} loading={saving} />
      </Card>

      <Button
        title="Account Settings"
        variant="secondary"
        onPress={() => router.push('/settings')}
        style={{ marginBottom: 10 }}
      />
      <Button title="Sign Out" variant="outline" onPress={handleLogout} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    fontFamily: Typography.serif,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center' },
  avatarActions: { flex: 1, marginLeft: 16 },
});
