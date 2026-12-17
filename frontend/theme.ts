export type ColorScheme = {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  accentDim: string;
  danger: string;
  dangerDim: string;
};

export const darkColors: ColorScheme = {
  bg: '#09090B',
  surface: '#121215',
  surface2: '#1B1B20',
  border: '#27272A',
  text: '#FAFAFA',
  muted: '#A1A1AA',
  accent: '#FAFAFA',
  onAccent: '#09090B',
  accentDim: 'rgba(250, 250, 250, 0.10)',
  danger: '#EF4444',
  dangerDim: 'rgba(239, 68, 68, 0.12)',
};

export const lightColors: ColorScheme = {
  bg: '#FAFAFA',
  surface: '#FFFFFF',
  surface2: '#F4F4F5',
  border: '#E4E4E7',
  text: '#09090B',
  muted: '#71717A',
  accent: '#18181B',
  onAccent: '#FFFFFF',
  accentDim: 'rgba(24, 24, 27, 0.07)',
  danger: '#DC2626',
  dangerDim: 'rgba(220, 38, 38, 0.10)',
};

// Cores ativas por defeito (retrocompatibilidade com ficheiros estáticos)
export const colors = darkColors;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  full: 999,
};

export const space = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
};
