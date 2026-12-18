import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Colors, Typography } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';

export default function SplashScreen() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const navigate = async () => {
      if (user) {
        if (user.role === 'artist') {
          router.replace('/(artist)');
        } else if (user.role === 'admin') {
          router.replace('/(admin)');
        } else {
          router.replace('/(customer)');
        }
        return;
      }

      const seenOnboarding = await AsyncStorage.getItem('glambook_onboarding_seen');
      if (seenOnboarding) {
        router.replace('/(auth)/login');
      } else {
        router.replace('/onboarding');
      }
    };

    const timer = setTimeout(navigate, 650);
    return () => clearTimeout(timer);
  }, [isLoading, user, router]);

  return (
    <View style={styles.container}>
      <View style={styles.emblem}>
        <Image source={require('../assets/icon.png')} style={styles.logoImage} />
      </View>
      <Text style={styles.brand}>GlamBook</Text>
      <Text style={styles.tagline}>Bridal Beauty · Saree Draping · Luxury Rentals</Text>
      <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 32 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emblem: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: Colors.secondary,
    borderWidth: 2,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 20,
  },
  logoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  brand: {
    fontFamily: Typography.serif,
    fontSize: 38,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 8,
    letterSpacing: 0.6,
    textAlign: 'center',
  },
});
