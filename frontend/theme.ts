export type ColorScheme = {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentDim: string;
  danger: string;
  dangerDim: string;
};

export const darkColors: ColorScheme = {
  bg: '#090D16',
  surface: '#111827',
  surface2: '#1A2234',
  border: '#243047',
  text: '#F8FAFC',
  muted: '#94A3B8',
  accent: '#3B82F6',
  accentDim: 'rgba(59, 130, 246, 0.15)',
  danger: '#EF4444',
  dangerDim: 'rgba(239, 68, 68, 0.12)',
};

export const lightColors: ColorScheme = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surface2: '#F1F5F9',
  border: '#E2E8F0',
  text: '#0F172A',
  muted: '#64748B',
  accent: '#2563EB',
  accentDim: 'rgba(37, 99, 235, 0.10)',
  danger: '#EF4444',
  dangerDim: 'rgba(239, 68, 68, 0.12)',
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
