import { getCategoryRule, type CategoryRule } from '@venddly/shared';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '../../lib/cn';
import { filterPickerGroups, pickable, pickerGroups } from './categoryModel';

interface Props {
  label: string;
  value: string;
  onChange: (id: string) => void;
  hint?: string;
}

const statusOf = (r: CategoryRule) => (r.level === 'BANNED' ? 'Not allowed' : r.legalStatus === 'PENDING_LEGAL' ? 'Not open yet' : null);

/**
 * Searchable, grouped category picker. Replaces the native select so groups, closed categories
 * and the current choice are easy to tell apart. Keyboard: arrows move, Enter picks, Escape closes.
 */
export function CategoryPicker({ label, value, onChange, hint }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => filterPickerGroups(pickerGroups(), query), [query]);
  const choosable = useMemo(() => groups.flatMap((g) => g.rules).filter((r) => pickable(r) || r.id === value), [groups, value]);
  const selected = value ? getCategoryRule(value) : undefined;
  const selectedGroup = selected ? pickerGroups().find((g) => g.rules.some((r) => r.id === selected.id))?.group : undefined;

  const close = (refocus = true) => {
    setOpen(false);
    setQuery('');
    if (refocus) trigger.current?.focus();
  };
  const pick = (r: CategoryRule) => {
    if (!pickable(r) && r.id !== value) return;
    onChange(r.id);
    close();
  };

  useEffect(() => {
    if (!open) return;
    setActive(value && choosable.some((r) => r.id === value) ? value : choosable[0]?.id ?? null);
    search.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open && active && !choosable.some((r) => r.id === active)) setActive(choosable[0]?.id ?? null);
  }, [open, active, choosable]);

  useEffect(() => {
    if (!open || !active) return;
    list.current?.querySelector(`[data-id="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKey = (e: KeyboardEvent) => {
    const i = choosable.findIndex((r) => r.id === active);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!choosable.length) return;
      const next = e.key === 'ArrowDown' ? (i + 1) % choosable.length : (i - 1 + choosable.length) % choosable.length;
      setActive(choosable[next]!.id);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const r = choosable[i];
      if (r) pick(r);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  const optId = (rid: string) => `${id}-opt-${rid}`;
  const noteId = `${id}-note`;

  return (
    <div className="field-label" ref={root}>
      <span id={`${id}-label`}>{label}</span>
      <div className="relative">
        <button
          ref={trigger}
          type="button"
          className={cn('input vd-picker-trigger', open && 'is-open')}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-describedby={hint ? noteId : undefined}
          onClick={() => (open ? close() : setOpen(true))}
          onKeyDown={(e) => {
            if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault();
              setOpen(true);
            }
          }}
        >
          <span id={`${id}-value`} className="min-w-0 flex-1 text-left">
            {selected ? (
              <>
                <span className="block truncate font-semibold text-[var(--text)]">{selected.label}</span>
                {selectedGroup && <span className="block truncate text-[0.72rem] font-medium text-[var(--text-3)]">{selectedGroup}</span>}
              </>
            ) : (
              <span className="text-[var(--text-3)]">Choose a category</span>
            )}
          </span>
          <ChevronDown className={cn('size-4 shrink-0 text-[var(--text-3)] transition-transform duration-150', open && 'rotate-180')} strokeWidth={2} aria-hidden />
        </button>

        {open && (
          <div className="vd-picker-panel" onKeyDown={onKey}>
            <div className="vd-picker-search">
              <Search className="size-4 shrink-0 text-[var(--text-3)]" aria-hidden />
              <input
                ref={search}
                type="text"
                role="combobox"
                aria-label="Search categories"
                aria-expanded
                aria-controls={`${id}-list`}
                aria-activedescendant={active ? optId(active) : undefined}
                placeholder="Search, for example cakes or phones"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  const first = filterPickerGroups(pickerGroups(), e.target.value).flatMap((g) => g.rules).find((r) => pickable(r) || r.id === value);
                  setActive(first?.id ?? null);
                }}
              />
            </div>
            <div ref={list} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="vd-picker-list">
              {groups.length === 0 && <p className="vd-picker-empty">No category matches "{query.trim()}". Try another word, or check "Not allowed on Venddly" below.</p>}
              {groups.map((g) => (
                <div key={g.group} role="group" aria-labelledby={`${id}-g-${g.group}`}>
                  <div id={`${id}-g-${g.group}`} className="vd-picker-group">
                    {g.group}
                  </div>
                  {g.rules.map((r) => {
                    const status = statusOf(r);
                    const disabled = !pickable(r) && r.id !== value;
                    const isSelected = r.id === value;
                    return (
                      <div
                        key={r.id}
                        id={optId(r.id)}
                        data-id={r.id}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={disabled || undefined}
                        className={cn('vd-picker-option', active === r.id && 'is-active', isSelected && 'is-selected', disabled && 'is-disabled')}
                        onMouseEnter={() => !disabled && setActive(r.id)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pick(r)}
                      >
                        <span className="min-w-0 flex-1">{r.label}</span>
                        {status && <span className="vd-picker-chip">{status}</span>}
                        {isSelected && <Check className="size-4 shrink-0 text-[var(--brand)]" strokeWidth={2.5} aria-hidden />}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {hint && (
        <p id={noteId} className="m-0 text-[0.72rem] font-medium text-[var(--text-3)]">
          {hint}
        </p>
      )}
    </div>
  );
}
