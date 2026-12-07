import { file } from 'bun';
import { describe, expect, test } from 'bun:test';
import { DESIGN_COLORS, DESIGN_RADIUS } from './designTokens';

const css = await file(new URL('../styles.css', import.meta.url)).text();

function blockFor(selector: string): string {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`Selector ${selector} not found in styles.css`);
  return css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
}

function cssVarsFor(selector: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const match of blockFor(selector).matchAll(/--vd-([a-z-]+):\s*([^;]+);/g)) {
    vars[match[1]!] = match[2]!.trim().toUpperCase();
  }
  return vars;
}

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

describe('styles.css theme variables match the Figma design tokens', () => {
  for (const mode of ['dark', 'light'] as const) {
    test(`${mode} mode has every token with the Figma value`, () => {
      const vars = cssVarsFor(`:root[data-theme="${mode}"] {`);
      for (const [key, value] of Object.entries(DESIGN_COLORS[mode])) {
        expect({ key, value: vars[kebab(key)] }).toEqual({ key, value: value.toUpperCase() });
      }
    });
  }

  test('both modes define the same token names', () => {
    expect(Object.keys(cssVarsFor(':root[data-theme="light"] {')).sort()).toEqual(
      Object.keys(cssVarsFor(':root[data-theme="dark"] {')).sort(),
    );
  });

  test('radius tokens match Figma', () => {
    expect(css).toContain(`--radius-md: ${DESIGN_RADIUS.md}px;`);
    expect(css).toContain(`--radius-lg: ${DESIGN_RADIUS.lg}px;`);
  });

  test('headings use DM Sans and body uses Inter', () => {
    expect(css).toContain('@import "@fontsource-variable/dm-sans"');
    expect(css).toContain('@import "@fontsource-variable/inter"');
    expect(css).toMatch(/--font-display:\s*"DM Sans Variable"/);
  });
});
