import { Platform } from 'react-native';

/**
 * Luma design tokens.
 * A restrained, Groq-inspired system: cool stone surfaces, near-black panels,
 * one electric orange accent, and tight grotesk / mono typography.
 */
export const colors = {
  bg: '#F4F4EF',
  bgDeep: '#EAEAE3',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F7F2',
  surfaceStrong: '#ECECE5',
  ink: '#161616',
  inkSoft: '#2D2F33',
  muted: '#686861',
  faint: '#9C9C94',
  line: '#E1E1D8',
  lineStrong: '#CECEC3',
  lime: '#F55036',
  limeSoft: '#FCE9E4',
  limeDeep: '#D94125',
  dark: '#0C0C0C',
  darkSoft: '#1A1A1A',
  peach: '#C88715',
  peachSoft: '#FAF2DF',
  lavender: '#1F7A4C',
  lavenderSoft: '#EAF3EE',
  blue: '#77776F',
  blueSoft: '#F1F1EB',
  white: '#FFFFFF',
  danger: '#BE402B',
  dangerSoft: '#FBEAE6',
  green: '#1F7A4C',
  greenSoft: '#EAF3EE',
  amber: '#C88715',
  amberSoft: '#FAF2DF',
  overlay: 'rgba(14, 14, 14, 0.5)',
};

export const fonts = {
  sans: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_600SemiBold',
  serif: 'SpaceGrotesk_600SemiBold',
  serifItalic: 'SpaceGrotesk_400Regular',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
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
    boxShadow: '0 24px 80px rgba(0, 0, 0, 0.22)',
  },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.18,
    shadowRadius: 36,
    elevation: 12,
  },
});

export const softShadow = Platform.select({
  web: {
    boxShadow: '0 1px 2px rgba(20, 20, 20, 0.04)',
  },
  default: {
    shadowColor: '#141414',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
});

export const categoryColor = (category: string) => {
  switch (category) {
    case 'meeting':
      return colors.lime;
    case 'focus':
      return colors.green;
    case 'personal':
      return colors.amber;
    default:
      return colors.blue;
  }
};

export const categorySoftColor = (category: string) => {
  switch (category) {
    case 'meeting':
      return colors.limeSoft;
    case 'focus':
      return colors.greenSoft;
    case 'personal':
      return colors.amberSoft;
    default:
      return colors.blueSoft;
  }
};

export const projectColor = (project: string) => {
  switch (project) {
    case 'Northwind':
      return colors.lime;
    case 'Studio':
      return '#8A8A82';
    case 'Meridian':
      return colors.amber;
    case 'Personal':
      return colors.green;
    default:
      return colors.lineStrong;
  }
};

export const priorityColor = (priority: string) => {
  switch (priority) {
    case 'high':
      return colors.lime;
    case 'medium':
      return colors.amber;
    default:
      return colors.faint;
  }
};
