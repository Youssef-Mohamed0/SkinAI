import React from 'react';
import { cn } from '@/lib/utils';

interface ShineBorderProps extends React.HTMLAttributes<HTMLDivElement> {
  borderWidth?: number;
  duration?: number;
  shineColor?: string | string[];
}

export function ShineBorder({
  borderWidth = 1.25,
  duration = 14,
  shineColor = ['#A78BFA', '#8B5CF6', '#38BDF8'],
  className,
  style,
  ...props
}: ShineBorderProps) {
  const colors = Array.isArray(shineColor) ? shineColor.join(', ') : shineColor;

  return (
    <div
      aria-hidden="true"
      data-duration={duration}
      style={
        {
          '--border-width': `${borderWidth}px`,
          backgroundImage: `linear-gradient(135deg, ${colors}, transparent 68%)`,
          mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          padding: 'var(--border-width)',
          ...style,
        } as React.CSSProperties
      }
      className={cn(
        'pointer-events-none absolute inset-0 size-full rounded-[inherit] opacity-80',
        className
      )}
      {...props}
    />
  );
}
