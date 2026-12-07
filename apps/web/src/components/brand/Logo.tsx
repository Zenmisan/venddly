import markUrl from '../../assets/logo-mark.webp';
import { cn } from '../../lib/cn';

/**
 * Venddly brand lockup from Figma ("Venddly brand", node 29:280): the "Logo / Mark" image
 * (55.68 x 36.54 in the design) and the "Venddly" wordmark in Text/Title (DM Sans Bold 20).
 * `size="sm"` is the app top-bar version (mark 31.97 x 20.98, node 27:2293).
 */
export function Logo({
  withWordmark = true,
  size = 'md',
  className,
}: {
  withWordmark?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const markClass = size === 'sm' ? 'h-[20.98px] w-[31.97px]' : 'h-[36.54px] w-[55.68px]';
  return (
    <span className={cn('inline-flex items-center', size === 'sm' ? 'gap-2' : 'gap-3', className)}>
      <img src={markUrl} alt={withWordmark ? '' : 'Venddly'} className={cn('shrink-0 object-contain', markClass)} />
      {withWordmark && <span className="type-title text-fg">Venddly</span>}
    </span>
  );
}
