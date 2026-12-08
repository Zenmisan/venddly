import { ringDash } from './chartModel';

/** Progress ring with "done/total" in the middle (setup progress). */
export function ProgressRing({ done, total, size = 72, label }: { done: number; total: number; size?: number; label: string }) {
  const r = (size - 8) / 2;
  const { circumference, offset } = ringDash(done, total, r);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={6} className="stroke-subtle" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={6}
          strokeLinecap="round"
          className="stroke-accent transition-[stroke-dashoffset] duration-700"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="num type-label absolute inset-0 flex items-center justify-center font-semibold text-fg" aria-hidden>
        {done}/{total}
      </span>
    </div>
  );
}
