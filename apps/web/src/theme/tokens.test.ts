import { file } from 'bun';
import { describe, expect, test } from 'bun:test';
import { DESIGN_COLORS, DESIGN_RADIUS, type ThemeMode } from './designTokens';

const css = await file(new URL('../styles.css', import.meta.url)).text();

/** All `--vd-*` hex variables declared in every block whose selector list includes `selector`. */
function cssVarsFor(selector: string): Record<string, string> {
  const vars: Record<string, string> = {};
  let from = 0;
  for (;;) {
    const at = css.indexOf(selector, from);
    if (at === -1) break;
    const block = css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
    for (const match of block.matchAll(/--vd-([a-z-]+):\s*(#[0-9A-Fa-f]{6});/g)) vars[match[1]!] = match[2]!.toUpperCase();
    from = at + selector.length;
  }
  if (!Object.keys(vars).length) throw new Error(`No --vd-* variables under ${selector}`);
  return vars;
}

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const MODES: ThemeMode[] = ['dark', 'light'];

describe('styles.css maps Venddly tokens onto VendorMind values (designTokens.ts)', () => {
  for (const mode of MODES) {
    test(`${mode} mode has every token with the same value`, () => {
      const vars = cssVarsFor(`:root[data-theme="${mode}"]`);
      for (const [key, value] of Object.entries(DESIGN_COLORS[mode])) {
        expect({ key, value: vars[kebab(key)] }).toEqual({ key, value: value.toUpperCase() });
      }
    });
  }

  test('both modes define the same token names', () => {
    expect(Object.keys(DESIGN_COLORS.light).sort()).toEqual(Object.keys(DESIGN_COLORS.dark).sort());
  });

  test('radius tokens', () => {
    for (const key of ['sm', 'md', 'lg', 'xl'] as const) {
      expect(css).toContain(`--radius-${key}: ${DESIGN_RADIUS[key]}px;`);
    }
  });

  test('display font is Plus Jakarta Sans, body Inter, numbers JetBrains Mono', () => {
    expect(css).toContain('@import "@fontsource-variable/plus-jakarta-sans"');
    expect(css).toContain('@import "@fontsource-variable/inter"');
    expect(css).toContain('@import "@fontsource-variable/jetbrains-mono"');
    expect(css).toContain('@import "./vendormind.css"');
  });
});

describe('contrast (WCAG AA) for body text', () => {
  // VendorMind's own tertiary grey and white-on-indigo buttons sit just under AA; they are kept as
  // VendorMind has them (replica, founder direction 2026-12-08). Body text must still pass.
  for (const mode of MODES) {
    const c = DESIGN_COLORS[mode];
    test(`${mode}: primary and secondary text reach 4.5:1 on page, surface and subtle`, () => {
      for (const fg of [c.textPrimary, c.textSecondary, c.accentText]) {
        for (const bg of [c.bgPage, c.bgSurface, c.bgSubtle]) {
          expect({ fg, bg, ok: contrast(fg, bg) >= 4.5 }).toEqual({ fg, bg, ok: true });
        }
      }
    });
  }
});
