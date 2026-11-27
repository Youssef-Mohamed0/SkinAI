import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight transition-colors',
  {
    variants: {
      variant: {
        default:
          'border-border bg-muted text-foreground',
        teal:
          'border-teal-200 bg-teal-50 text-[#0F766E] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300',
        cyan:
          'border-cyan-200 bg-cyan-50 text-[#0E7490] dark:border-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-300',
        emerald:
          'border-emerald-200 bg-emerald-50 text-[#047857] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
        amber:
          'border-amber-300 bg-amber-50 text-[#92400E] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300',
        rose:
          'border-rose-200 bg-rose-50 text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300',
        outline:
          'border-border bg-transparent text-muted-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
