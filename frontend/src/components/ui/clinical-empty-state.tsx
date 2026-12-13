import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ClinicalEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionIcon?: LucideIcon;
  onAction?: () => void;
  actionVariant?: 'default' | 'outline';
  compact?: boolean;
  className?: string;
}

/**
 * Reusable clinical empty state card for archive lists, history tables,
 * and longitudinal charts when no records exist yet.
 */
export function ClinicalEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionIcon: ActionIcon,
  onAction,
  actionVariant = 'default',
  compact = false,
  className,
}: ClinicalEmptyStateProps) {
  return (
    <div
      className={cn(
        'clinical-subcard flex flex-col items-center justify-center rounded-xl text-center',
        compact ? 'h-full min-h-[220px] p-6' : 'p-8',
        className
      )}
    >
      <div className="glass-pill mb-3 flex h-11 w-11 items-center justify-center rounded-xl text-[#6D28D9] dark:text-[#A78BFA]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button
          type="button"
          variant={actionVariant}
          size="sm"
          onClick={onAction}
          className="mt-4 min-h-[44px] px-4"
        >
          {ActionIcon && <ActionIcon className="h-4 w-4" aria-hidden="true" />}
          <span>{actionLabel}</span>
        </Button>
      )}
    </div>
  );
}
