import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { api } from './api';

/**
 * Prompts the user to pick a square profile image, uploads it to `/uploads/image`,
 * and persists it on the authenticated user via `PUT /auth/me`.
 * Returns the uploaded image URL, or `null` if the user cancelled.
 */
export async function pickAndUploadProfileImage(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Photo library permission is required to select a profile picture.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const asset = result.assets[0];
  const formData = new FormData();
  formData.append('folder', 'profiles');

  if (Platform.OS === 'web') {
    const resp = await fetch(asset.uri);
    const blob = await resp.blob();
    formData.append('image', blob, asset.fileName || `profile_${Date.now()}.jpg`);
  } else {
    formData.append('image', {
      uri: asset.uri,
      name: asset.fileName || `profile_${Date.now()}.jpg`,
      type: asset.mimeType || 'image/jpeg',
    } as unknown as Blob);
  }

  const uploadRes = await api.post('/uploads/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  const url: string = uploadRes.data.data.url;
  await api.put('/auth/me', { profileImage: url });
  return url;
}

export async function removeProfileImage(): Promise<void> {
  await api.put('/auth/me', { profileImage: '' });
}
