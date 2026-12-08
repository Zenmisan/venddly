import { cn } from '../../lib/cn';

/** On/off pill from the Figma Catalog screens ("Available to buy  On"). A real switch for screen readers. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'type-caption inline-flex min-h-7 min-w-11 items-center justify-center rounded-full px-2 transition',
        checked ? 'bg-accent-subtle text-accent' : 'bg-subtle text-fg-secondary',
        disabled && 'opacity-60',
      )}
    >
      {checked ? 'On' : 'Off'}
    </button>
  );
}
