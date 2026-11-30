import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-xs font-semibold transition-[transform,opacity,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#6D28D9] text-white hover:bg-[#5B21B6] border border-violet-400/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_8px_24px_-6px_rgba(109,40,217,0.45)] dark:bg-[#7C3AED] dark:text-white dark:hover:bg-[#6D28D9] dark:border-violet-300/35 dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.32),0_10px_28px_-6px_rgba(139,92,246,0.55)]',
        secondary:
          'glass-subtle text-foreground hover:bg-violet-500/10 dark:hover:bg-white/10',
        outline:
          'glass-pill text-foreground hover:border-violet-400/50 hover:bg-violet-500/10 dark:hover:bg-white/10',
        ghost:
          'text-muted-foreground hover:bg-violet-500/10 hover:text-foreground dark:hover:bg-white/10',
        destructive:
          'bg-[#C81941] text-white hover:bg-[#AD1437] border border-rose-300/30 dark:bg-[#E11D48] dark:text-white dark:hover:bg-[#BE123C] shadow-[inset_0_1px_1px_rgba(255,255,255,0.24)]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-sm font-bold',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';

export { buttonVariants };
