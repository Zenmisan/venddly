import { Moon, Sun } from 'lucide-react';
import { copy } from '../copy/en';
import { useTheme } from '../theme/useTheme';
import { IconButton } from './ui/IconButton';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <IconButton
      icon={theme === 'dark' ? Sun : Moon}
      label={theme === 'dark' ? copy.theme.toLight : copy.theme.toDark}
      onClick={toggle}
      className={className}
    />
  );
}
