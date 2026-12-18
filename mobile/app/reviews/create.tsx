import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Card, ErrorBanner, Header, Input, Screen } from '../../components/UI';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';

export default function CreateReviewScreen() {
  const params = useLocalSearchParams<{
    artistId?: string;
    sareeId?: string;
    serviceId?: string;
    bookingId?: string;
    rentalId?: string;
    targetName?: string;
  }>();
  const router = useRouter();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isComplaint, setIsComplaint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (comment.trim().length < 3) {
      setError('Please write a short review or feedback.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/reviews', {
        artistId: params.artistId,
        sareeId: params.sareeId,
        serviceId: params.serviceId,
        bookingId: params.bookingId,
        rentalId: params.rentalId,
        rating,
        comment: comment.trim(),
        isComplaint,
      });
      Alert.alert('Thank You!', 'Your review has been submitted.');
      router.back();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <Header
        title="Submit Review"
        subtitle={params.targetName ? `Reviewing ${params.targetName}` : 'Share your experience'}
        showBack
      />
      <ErrorBanner message={error} />

      <Card>
        <Text style={styles.label}>Your Rating</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Pressable key={star} onPress={() => setRating(star)} style={styles.starBtn}>
              <Ionicons
                name={star <= rating ? 'star' : 'star-outline'}
                size={32}
                color={Colors.accent}
              />
            </Pressable>
          ))}
        </View>

        <Input
          label="Your Review"
          placeholder="Tell other customers about quality, punctuality, or saree condition..."
          multiline
          value={comment}
          onChangeText={setComment}
        />

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>Mark as a formal complaint for Admin review</Text>
          <Switch
            value={isComplaint}
            onValueChange={setIsComplaint}
            trackColor={{ true: Colors.danger, false: Colors.border }}
          />
        </View>

        <Button
          title="Submit Review"
          onPress={handleSubmit}
          loading={submitting}
          style={{ marginTop: 14 }}
        />
      </Card>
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
  starsRow: { flexDirection: 'row', marginBottom: Spacing.lg },
  starBtn: { marginRight: 10 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  switchText: { flex: 1, fontSize: 13, color: Colors.textMuted, paddingRight: 12 },
});
