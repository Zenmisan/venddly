import { VENDDLY_COLORS } from '@venddly/shared';

/**
 * Venddly design tokens. Colors come from VENDDLY_COLORS in @venddly/shared, which matches the
 * "Vendly Design" Figma variables (api_requests.md #10, live 2026-12-07; checked key for key).
 * src/theme/tokens.test.ts fails if styles.css drifts from these values.
 */
export const DESIGN_COLORS = { light: VENDDLY_COLORS.light, dark: VENDDLY_COLORS.dark } as const;

export type ThemeMode = keyof typeof DESIGN_COLORS;

/** Figma spacing (space-1 .. space-6) and radius variables, in px. */
export const DESIGN_SPACE = [4, 8, 12, 16, 24, 32] as const;
export const DESIGN_RADIUS = { md: 10, lg: 16, full: 999 } as const;
