export const colors = {
  primary: '#1B7A4A',       // deep green
  primaryLight: '#D4EDDA',
  primaryDark: '#125436',
  accent: '#F5A623',        // warm gold
  accentLight: '#FFF3DC',
  danger: '#E53935',
  dangerLight: '#FDECEA',
  success: '#43A047',
  successLight: '#E8F5E9',
  pending: '#FB8C00',
  pendingLight: '#FFF3E0',
  background: '#F4F6F4',
  surface: '#FFFFFF',
  border: '#E0E0E0',
  text: '#1A1A1A',
  textSecondary: '#6B6B6B',
  textMuted: '#9E9E9E',
  white: '#FFFFFF',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

export const typography = {
  h1: { fontSize: 28, fontWeight: '700', color: colors.text },
  h2: { fontSize: 22, fontWeight: '700', color: colors.text },
  h3: { fontSize: 18, fontWeight: '600', color: colors.text },
  body: { fontSize: 15, fontWeight: '400', color: colors.text },
  bodyBold: { fontSize: 15, fontWeight: '600', color: colors.text },
  caption: { fontSize: 12, fontWeight: '400', color: colors.textSecondary },
  label: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
};

export const shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
};
