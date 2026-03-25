// RetailScan Pro — Design System v2
// Premium retail POS — Teal/Slate palette with refined typography and spacing

export const COLORS = {
  // Primary palette — Deep Teal
  primary: '#0D9488',
  primaryDark: '#0F766E',
  primaryLight: '#2DD4BF',
  primarySoft: '#CCFBF1',
  primaryMuted: 'rgba(13, 148, 136, 0.12)',

  // Accent — Amber/Gold for highlights and CTAs
  accent: '#F59E0B',
  accentDark: '#D97706',
  accentLight: '#FBBF24',
  accentSoft: '#FEF3C7',

  // Success — Emerald
  success: '#10B981',
  successDark: '#059669',
  successLight: '#34D399',
  successSoft: '#D1FAE5',

  // Warning — Orange
  warning: '#F97316',
  warningDark: '#EA580C',
  warningLight: '#FB923C',
  warningSoft: '#FFF7ED',

  // Danger — Red
  danger: '#EF4444',
  dangerDark: '#DC2626',
  dangerLight: '#F87171',
  dangerSoft: '#FEF2F2',

  // Neutral palette — Cool Slate
  background: '#F1F5F9',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceSubdued: '#F8FAFC',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderFocused: '#0D9488',

  // Text — high contrast slate
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textTertiary: '#94A3B8',
  textOnPrimary: '#FFFFFF',
  textOnDark: '#F8FAFC',
  textLink: '#0D9488',

  // Dark overlays
  overlay: 'rgba(15, 23, 42, 0.6)',
  overlayLight: 'rgba(15, 23, 42, 0.3)',

  // Payment-specific
  upiGreen: '#00897B',
  upiBackground: '#E0F2F1',
  cashAmber: '#FF8F00',
  cashBackground: '#FFF8E1',

  // Scanner
  scannerOverlay: 'rgba(0, 0, 0, 0.7)',
  scannerFrame: '#2DD4BF',
};

export const GRADIENTS = {
  primary: ['#0F766E', '#0D9488'],
  header: ['#0F766E', '#14B8A6'],
  success: ['#059669', '#10B981'],
  accent: ['#D97706', '#F59E0B'],
  card: ['#FFFFFF', '#F8FAFC'],
  dark: ['#0F172A', '#1E293B'],
};

export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  xxxxl: 40,
  section: 48,
};

export const FONT_SIZE = {
  xxs: 9,
  xs: 10,
  sm: 12,
  md: 14,
  body: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  title: 32,
  hero: 40,
};

export const FONT_WEIGHT = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
};

export const LINE_HEIGHT = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.75,
};

export const BORDER_RADIUS = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

export const SHADOWS = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  xl: {
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  glow: {
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
};

// Animation durations (ms) — used by Animated API
export const ANIMATION = {
  fast: 150,
  normal: 250,
  slow: 400,
  spring: { tension: 50, friction: 7 },
};

// Touch target minimums (accessibility)
export const TOUCH = {
  minHeight: 44,
  minWidth: 44,
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
};

// Icon sizes
export const ICON_SIZE = {
  xs: 14,
  sm: 18,
  md: 22,
  lg: 26,
  xl: 32,
  xxl: 40,
};
