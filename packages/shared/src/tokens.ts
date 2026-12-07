/**
 * Venddly Brand & Design System Tokens
 * Synced 1:1 with the `Vendly Design` Figma file variables
 * (Design System page 1:4 & Wireframes dark values 1:3).
 */

export const VENDDLY_BRAND = {
  name: 'Venddly',
  platformAiName: 'Zinc',
  fontFamily: {
    display: '"DM Sans Variable", "DM Sans", system-ui, sans-serif',
    sans: '"Inter Variable", Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  spacingScalePx: [4, 8, 12, 16, 24, 32, 48] as const,
  radiusPx: { md: 10, lg: 16, full: 999 } as const,
  defaultTheme: 'system-fallback-dark' as const,
  minTapTargetPx: 44,
  minPhoneBodyFontPx: 14,
  iconStrokePx: 1.5,
} as const;

export const VENDDLY_COLORS = {
  light: {
    bgPage: '#F7F7F1',
    bgSurface: '#FFFFFF',
    bgSubtle: '#ECEFE8',
    borderDefault: '#DAE2D9',
    textPrimary: '#10231F',
    textSecondary: '#52635D',
    textInverse: '#FFFFFF',
    accentDefault: '#00664E',
    accentSubtle: '#DDF2E7',
    statusSuccess: '#19613A',
    statusSuccessSubtle: '#E0F2E4',
    statusWarning: '#83510C',
    statusWarningSubtle: '#FFF0D2',
    statusDanger: '#AC302E',
    statusDangerSubtle: '#FDE7E6',
  },
  dark: {
    bgPage: '#10231F',
    bgSurface: '#182C28',
    bgSubtle: '#263B36',
    borderDefault: '#364A44',
    textPrimary: '#FFFFFF',
    textSecondary: '#AEBFB8',
    textInverse: '#10231F',
    accentDefault: '#62DBAD',
    accentSubtle: '#20453B',
    statusSuccess: '#9CE0AE',
    statusSuccessSubtle: '#263B36',
    statusWarning: '#F9CE86',
    statusWarningSubtle: '#263B36',
    statusDanger: '#FFA6A1',
    statusDangerSubtle: '#263B36',
  },
} as const;

export type VenddlyThemeMode = keyof typeof VENDDLY_COLORS;
export const VENDDLY_SPACE = VENDDLY_BRAND.spacingScalePx;
export const VENDDLY_RADIUS = VENDDLY_BRAND.radiusPx;
