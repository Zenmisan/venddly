/** Pure maths for the small charts, kept apart from the markup so it can be tested. */

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Bar heights in percent of the largest value. A non-zero value never drops below 4% so it stays visible. */
export function barPercents(values: number[]): number[] {
  const v = values.map(clean);
  const max = Math.max(0, ...v);
  if (max === 0) return v.map(() => 0);
  return v.map((x) => (x === 0 ? 0 : Math.max(4, Math.round((x / max) * 100))));
}

/** Meter widths in percent: of `total` when given (a funnel), else of the largest item. */
export function meterPercents(values: number[], total?: number): number[] {
  const v = values.map(clean);
  const base = total && total > 0 ? total : Math.max(0, ...v);
  if (base === 0) return v.map(() => 0);
  return v.map((x) => (x === 0 ? 0 : Math.max(2, Math.min(100, Math.round((x / base) * 100)))));
}

export function isAllZero(values: number[]): boolean {
  return values.every((x) => clean(x) === 0);
}

/** Stroke dash numbers for a progress ring of radius `r`. */
export function ringDash(done: number, total: number, r: number) {
  const circumference = 2 * Math.PI * r;
  const ratio = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0;
  return { circumference, offset: circumference * (1 - ratio) };
}
