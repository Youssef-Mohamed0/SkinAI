import React, { type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BentoGridProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
  className?: string;
}

interface BentoCardProps extends ComponentPropsWithoutRef<'div'> {
  name: string;
  className?: string;
  background?: ReactNode;
  Icon?: React.ElementType;
  description: string;
  cta?: string;
  onAction?: () => void;
  badge?: ReactNode;
  children?: ReactNode;
}

export function BentoGrid({ children, className, ...props }: BentoGridProps) {
  return (
    <div
      className={cn('grid w-full grid-cols-1 gap-4 md:grid-cols-6', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function BentoCard({
  name,
  className,
  background,
  Icon,
  description,
  cta,
  onAction,
  badge,
  children,
  ...props
}: BentoCardProps) {
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onClick={onAction}
      className={cn(
        'group clinical-card relative flex flex-col justify-between overflow-hidden rounded-2xl p-6 transition-all duration-200 hover:border-teal-500/40',
        onAction && 'cursor-pointer',
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(360px circle at var(--mx, 50%) var(--my, 0%), rgba(20, 184, 166, 0.08), transparent 65%)',
        }}
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        {Icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-elevated text-[#0F766E] dark:text-teal-400">
            <Icon className="h-5 w-5" />
          </div>
        )}
        {badge}
      </div>

      {background && <div className="relative z-10 my-4">{background}</div>}
      {children && <div className="relative z-10 my-3">{children}</div>}

      <div className="relative z-10 mt-auto space-y-1.5 pt-2">
        <h3 className="text-base font-bold tracking-tight text-foreground">{name}</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
        {cta && onAction && (
          <div className="pt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-teal-400">
            <span>{cta}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180" />
          </div>
        )}
      </div>
    </div>
  );
}
