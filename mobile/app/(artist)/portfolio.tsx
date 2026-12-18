import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, StyleSheet, Text } from 'react-native';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
} from '../../components/UI';
import { Colors, Spacing } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { PortfolioImage } from '../../types';

export default function ArtistPortfolioManagementScreen() {
  const [images, setImages] = useState<PortfolioImage[]>([]);
  const [imageUrl, setImageUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('Bridal Makeup');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadPortfolio = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/artists/me/profile');
      setImages(res.data.data.artist.portfolioImages || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const handlePickAndUpload = async () => {
    setError('');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Photo library permission is required to upload portfolio photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('folder', 'portfolio');
      formData.append('image', {
        uri: asset.uri,
        name: asset.fileName || `portfolio_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      } as unknown as Blob);

      const uploadRes = await api.post('/uploads/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const addRes = await api.post('/artists/me/portfolio', {
        url: uploadRes.data.data.url,
        publicId: uploadRes.data.data.publicId,
        caption: caption.trim(),
        category: category.trim(),
      });
      setImages(addRes.data.data || []);
      setCaption('');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleAddByUrl = async () => {
    if (!imageUrl.trim()) return;
    setUploading(true);
    setError('');
    try {
      const res = await api.post('/artists/me/portfolio', {
        url: imageUrl.trim(),
        caption: caption.trim(),
        category: category.trim(),
      });
      setImages(res.data.data || []);
      setImageUrl('');
      setCaption('');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = (imageId?: string) => {
    if (!imageId) return;
    Alert.alert('Remove Photo', 'Delete this photo from your portfolio?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await api.delete(`/artists/me/portfolio/${imageId}`);
            setImages(res.data.data || []);
          } catch (err) {
            setError(extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <Header title="Portfolio Management" subtitle="Showcase your work to clients" showBack />
      <ErrorBanner message={error} />

      <Card>
        <Input
          label="Caption"
          placeholder="e.g. Kandyan Bridal Look"
          value={caption}
          onChangeText={setCaption}
        />
        <Input
          label="Category"
          placeholder="Bridal Makeup, Saree Draping, Mehndi"
          value={category}
          onChangeText={setCategory}
        />
        <Button
          title="Upload Photo from Device"
          icon="cloud-upload-outline"
          onPress={handlePickAndUpload}
          loading={uploading}
          style={{ marginBottom: 12 }}
        />
        <Input
          label="Or Add Hosted Image URL"
          placeholder="https://..."
          value={imageUrl}
          onChangeText={setImageUrl}
        />
        <Button title="Add URL to Portfolio" variant="outline" onPress={handleAddByUrl} loading={uploading} />
      </Card>

      {loading ? (
        <LoadingState message="Loading portfolio..." />
      ) : images.length === 0 ? (
        <EmptyState title="No portfolio photos yet" />
      ) : (
        images.map((img, idx) => (
          <Card key={img._id || idx}>
            <Image source={{ uri: img.url }} style={styles.photo} />
            {img.caption ? <Text style={styles.caption}>{img.caption}</Text> : null}
            <Button
              title="Remove Photo"
              variant="danger"
              onPress={() => handleRemove(img._id)}
              style={{ marginTop: 10, paddingVertical: 10 }}
            />
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: Colors.secondary,
  },
  caption: { fontSize: 14, fontWeight: '600', color: Colors.text, marginTop: Spacing.sm },
});
