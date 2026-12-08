import { cn } from '../../lib/cn';

/** Knob switch from the Figma settings screens. 44 px tap target, real switch role. */
export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex size-11 shrink-0 items-center justify-center disabled:opacity-50"
    >
      <span className={cn('relative h-6 w-10 rounded-full border transition-colors', checked ? 'border-accent bg-accent' : 'border-line bg-subtle')}>
        <span className={cn('absolute top-0.5 size-[18px] rounded-full bg-surface shadow transition-[left]', checked ? 'left-[18px]' : 'left-0.5')} />
      </span>
    </button>
  );
}

/** Label + hint + toggle row used across settings. */
export function ToggleRow({ label, hint, checked, onChange, disabled, locked }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; locked?: string }) {
  return (
    <div className="flex items-center gap-3 border-t border-line py-2 first:border-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="type-label">{label}</span>
        {hint && <span className="type-body-sm text-fg-secondary">{hint}</span>}
      </div>
      {locked ? <span className="type-caption rounded-full bg-accent-subtle px-2 py-1 text-accent">{locked}</span> : <Toggle checked={checked} onChange={onChange} label={label} disabled={disabled} />}
    </div>
  );
}
