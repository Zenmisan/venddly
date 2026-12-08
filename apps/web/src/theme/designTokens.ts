/**
 * Venddly web colour tokens = VendorMind's palette (src/vendormind.css, copied verbatim; founder
 * direction 2026-12-08), plus a light variant VendorMind never had. styles.css maps Venddly's
 * --vd-* names onto these values; tokens.test.ts checks they match.
 */
export const DESIGN_COLORS = {
  dark: {
    bgPage: '#0A0A0F',
    bgSurface: '#13131A',
    bgSubtle: '#1C1C28',
    borderDefault: '#2A2A3D',
    textPrimary: '#F1F0FF',
    textSecondary: '#A09DC0',
    textTertiary: '#6B6890',
    textInverse: '#FFFFFF',
    accentDefault: '#6366F1',
    accentText: '#818CF8',
    accentSubtle: '#1D1D3A',
    statusSuccess: '#34D399',
    statusSuccessSubtle: '#10231D',
    statusWarning: '#FCD34D',
    statusWarningSubtle: '#2A2112',
    statusDanger: '#FCA5A5',
    statusDangerSubtle: '#2A1519',
    chartInfo: '#3B82F6',
    chartViolet: '#8B5CF6',
    chartTeal: '#14B8A6',
  },
  light: {
    bgPage: '#F7F7FB',
    bgSurface: '#FFFFFF',
    bgSubtle: '#F1F1F7',
    borderDefault: '#E4E4EE',
    textPrimary: '#111018',
    textSecondary: '#55526E',
    textTertiary: '#8A87A6',
    textInverse: '#FFFFFF',
    accentDefault: '#6366F1',
    accentText: '#4F46E5',
    accentSubtle: '#EEEEFF',
    statusSuccess: '#047857',
    statusSuccessSubtle: '#E6F6EF',
    statusWarning: '#B45309',
    statusWarningSubtle: '#FEF3E2',
    statusDanger: '#B91C1C',
    statusDangerSubtle: '#FDECEC',
    chartInfo: '#2563EB',
    chartViolet: '#7C3AED',
    chartTeal: '#0F766E',
  },
} as const;

export type ThemeMode = keyof typeof DESIGN_COLORS;

/** VendorMind radii (--radius-sm .. --radius-xl), in px. */
export const DESIGN_SPACE = [4, 8, 12, 16, 24, 32] as const;
export const DESIGN_RADIUS = { sm: 8, md: 12, lg: 16, xl: 20, full: 999 } as const;
