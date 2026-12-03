import { Platform } from 'react-native';

/**
 * Luma design tokens.
 * Near-black bot workspace: charcoal panels, white pill actions, acid-green
 * status accents, and a roster of colored bot avatars.
 */
export const colors = {
  bg: '#070707',
  bgDeep: '#000000',
  surface: '#0D0D0D',
  surfaceAlt: '#121212',
  surfaceStrong: '#1A1A1A',
  ink: '#F2F2EF',
  inkSoft: '#D0D0CB',
  muted: '#8A8A85',
  faint: '#60605C',
  line: '#232322',
  lineStrong: '#343431',
  lime: '#B8F65D',
  limeSoft: 'rgba(184, 246, 93, 0.10)',
  limeDeep: '#9CDE3D',
  dark: '#0A0A0A',
  darkSoft: '#141414',
  peach: '#FFB067',
  peachSoft: 'rgba(255, 176, 103, 0.11)',
  lavender: '#C4A7FF',
  lavenderSoft: 'rgba(196, 167, 255, 0.11)',
  blue: '#77C8FF',
  blueSoft: 'rgba(119, 200, 255, 0.10)',
  white: '#FFFFFF',
  danger: '#FF6B57',
  dangerSoft: 'rgba(255, 107, 87, 0.12)',
  green: '#7BE0A3',
  greenSoft: 'rgba(123, 224, 163, 0.10)',
  amber: '#FFD166',
  amberSoft: 'rgba(255, 209, 102, 0.10)',
  overlay: 'rgba(0, 0, 0, 0.68)',
};

export const fonts = {
  sans: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'Inter_600SemiBold',
  displayMedium: 'Inter_500Medium',
  serif: 'Inter_500Medium',
  serifItalic: 'Inter_400Regular',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
  wordmark: 'SpaceGrotesk_700Bold',
};

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const shadow = Platform.select({
  web: {
    boxShadow: '0 30px 90px rgba(0, 0, 0, 0.55)',
  },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.5,
    shadowRadius: 50,
    elevation: 16,
  },
});

export const softShadow = Platform.select({
  web: {
    boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.02)',
  },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 1,
  },
});

export const categoryColor = (category: string) => {
  switch (category) {
    case 'meeting':
      return colors.blue;
    case 'focus':
      return colors.lime;
    case 'personal':
      return colors.peach;
    default:
      return colors.lavender;
  }
};

export const categorySoftColor = (category: string) => {
  switch (category) {
    case 'meeting':
      return colors.blueSoft;
    case 'focus':
      return colors.limeSoft;
    case 'personal':
      return colors.peachSoft;
    default:
      return colors.lavenderSoft;
  }
};

export const projectColor = (project: string) => {
  switch (project) {
    case 'Northwind':
      return colors.lime;
    case 'Studio':
      return colors.blue;
    case 'Meridian':
      return colors.peach;
    case 'Personal':
      return colors.lavender;
    default:
      return colors.lineStrong;
  }
};

export const priorityColor = (priority: string) => {
  switch (priority) {
    case 'high':
      return colors.peach;
    case 'medium':
      return colors.amber;
    default:
      return colors.faint;
  }
};
