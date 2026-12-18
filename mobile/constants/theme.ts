import { Platform } from 'react-native';

export const Colors = {
  // Stitch "Concept: Velvet" + GlamBook Design System palette
  background: '#14100E',       // Deep Velvet Espresso
  surface: '#211A17',          // Warm Dark Card Surface
  surfaceElevated: '#2A211D',  // Search bar / elevated input surface
  surfaceSoft: '#261D19',
  primary: '#D6B274',          // Champagne Gold (Primary CTA & Active state)
  primaryDark: '#C8A46A',      // Rich Gold
  secondary: '#2E2224',        // Deep Rose-tinted container
  rose: '#C77D8A',             // Dusty Rose accent
  roseDark: '#8A4B58',         // Bridal Berry / Tertiary
  roseSoft: '#352227',
  text: '#F7F0EA',             // Warm Cream Ivory Text
  textMuted: '#B7A79B',        // Warm Taupe Muted Text
  textLight: '#85756B',        // Subtle label text
  accent: '#D6B274',           // Champagne Gold
  accentSoft: '#33281A',       // Gold-tinted badge surface
  border: '#382D28',           // Subtle warm espresso border
  success: '#4CAF7A',
  successSoft: '#163324',
  warning: '#E09F3E',
  warningSoft: '#362712',
  danger: '#E06C75',
  dangerSoft: '#3A1D20',
  info: '#74A9D8',
  infoSoft: '#1A2B3A',
  buttonTextOnGold: '#1A1310', // Dark espresso text on gold pills
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 18,
  xl: 26,
  xxl: 34,
};

export const Radius = {
  sm: 12,
  md: 18,
  lg: 24,
  pill: 999,
};

export const Typography = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
};

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 14,
    },
    android: {
      elevation: 4,
    },
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 14,
    },
  }),
};

export const SERVICE_CATEGORIES = [
  'Saree Draping',
  'Saree Pleating',
  'Saree Ironing',
  'Mehndi',
  'Simple Makeup',
  'Bridal Makeup',
] as const;

export const SAREE_CATEGORIES = [
  'Bridal Sarees',
  'Kanchipuram Sarees',
  'Silk Sarees',
  'Traditional Sarees',
  'Party Wear Sarees',
  'Reception Sarees',
] as const;
