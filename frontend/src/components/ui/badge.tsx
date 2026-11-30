import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight transition-colors',
  {
    variants: {
      variant: {
        default:
          'glass-pill text-foreground',
        violet:
          'border-violet-300/70 bg-violet-50/85 text-[#5B21B6] backdrop-blur-md dark:border-violet-400/35 dark:bg-violet-500/20 dark:text-[#DDD6FE]',
        teal:
          'border-violet-300/70 bg-violet-50/85 text-[#5B21B6] backdrop-blur-md dark:border-violet-400/35 dark:bg-violet-500/20 dark:text-[#DDD6FE]',
        cyan:
          'border-sky-300/70 bg-sky-50/85 text-[#0369A1] backdrop-blur-md dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-[#7DD3FC]',
        emerald:
          'border-emerald-300/70 bg-emerald-50/85 text-[#047857] backdrop-blur-md dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-[#6EE7B7]',
        amber:
          'border-amber-300/80 bg-amber-50/90 text-[#92400E] backdrop-blur-md dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-[#FDE68A]',
        rose:
          'border-rose-300/70 bg-rose-50/85 text-[#BE123C] backdrop-blur-md dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-[#FDA4AF]',
        outline:
          'glass-pill bg-transparent text-muted-foreground',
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
