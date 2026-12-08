import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';
import { IconButton } from './IconButton';

/**
 * Right slide-over (VendorMind order drawer). Full screen on phones, 440 px panel from `sm`.
 * Uses the native <dialog> so focus is trapped, Esc closes it and the page behind is inert.
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  closeLabel = 'Close',
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'fixed inset-0 m-0 ml-auto h-dvh max-h-none w-full max-w-none bg-surface p-0 text-fg shadow-lg sm:w-[440px] sm:border-l sm:border-line',
        'backdrop:bg-black/50 backdrop:backdrop-blur-sm open:motion-safe:animate-[drawer-in_220ms_cubic-bezier(0.16,1,0.3,1)]',
      )}
    >
      {open && (
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-3 border-b border-line px-5 py-3">
            <h2 className="type-title min-w-0 flex-1 truncate">{title}</h2>
            <IconButton icon={X} label={closeLabel} onClick={onClose} />
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap gap-2 border-t border-line bg-surface px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
