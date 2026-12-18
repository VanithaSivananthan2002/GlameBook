import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/UI';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';

const SLIDES = [
  {
    icon: 'sparkles-outline' as const,
    title: 'Certified Bridal & Beauty Artists',
    subtitle:
      'Discover trusted professionals for Bridal Makeup, Saree Draping, Pleating, Ironing, and Mehndi—at your home or studio.',
  },
  {
    icon: 'ribbon-outline' as const,
    title: 'Curated Luxury Saree Rentals',
    subtitle:
      'Browse Bridal, Kanchipuram, Silk, and Reception sarees with instant date availability checks and transparent security deposits.',
  },
  {
    icon: 'calendar-outline' as const,
    title: 'Seamless Bridal Packages & PayHere',
    subtitle:
      'Combine makeup, draping, mehndi, and saree rentals into custom bridal suites with secure PayHere, bank transfer, or cash payments.',
  },
];

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const router = useRouter();

  const finishOnboarding = async () => {
    await AsyncStorage.setItem('glambook_onboarding_seen', 'true');
    router.replace('/(auth)/login');
  };

  const handleNext = () => {
    if (index < SLIDES.length - 1) {
      setIndex(index + 1);
    } else {
      finishOnboarding();
    }
  };

  const slide = SLIDES[index];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brandSmall}>GlamBook</Text>
        <Pressable onPress={finishOnboarding}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.center}>
        <View style={styles.iconCircle}>
          <Ionicons name={slide.icon} size={56} color={Colors.primaryDark} />
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>

        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === index ? { width: 24, backgroundColor: Colors.primary } : null,
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title={index === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          onPress={handleNext}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandSmall: {
    fontFamily: Typography.serif,
    fontSize: 22,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  skip: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
  },
  iconCircle: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: Colors.secondary,
    borderWidth: 2,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  title: {
    fontFamily: Typography.serif,
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    marginTop: Spacing.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.border,
    marginHorizontal: 4,
  },
  footer: {
    paddingBottom: Spacing.md,
  },
});
