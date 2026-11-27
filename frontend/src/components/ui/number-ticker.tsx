import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface NumberTickerProps extends ComponentPropsWithoutRef<'span'> {
  value: number;
  startValue?: number;
  direction?: 'up' | 'down';
  delay?: number;
  decimalPlaces?: number;
}

export function NumberTicker({
  value,
  startValue = 0,
  direction = 'up',
  delay = 0,
  className,
  decimalPlaces = 0,
  ...props
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();
  const isInView = useInView(ref, { once: true, margin: '0px' });

  const formatNum = (n: number) =>
    Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimalPlaces,
      maximumFractionDigits: decimalPlaces,
    }).format(Number(n.toFixed(decimalPlaces)));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const target = direction === 'down' ? startValue : value;
    const from = direction === 'down' ? value : startValue;

    if (reduceMotion) {
      el.textContent = formatNum(target);
      return;
    }

    let rafId: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (isInView) {
      const durationMs = 420;
      timer = setTimeout(() => {
        const startTime = performance.now();
        const step = (now: number) => {
          const progress = Math.min(1, (now - startTime) / durationMs);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = from + (target - from) * eased;
          if (ref.current) {
            ref.current.textContent = formatNum(progress >= 1 ? target : current);
          }
          if (progress < 1) {
            rafId = requestAnimationFrame(step);
          }
        };
        rafId = requestAnimationFrame(step);
      }, delay * 1000);
    }

    return () => {
      if (timer !== null) clearTimeout(timer);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isInView, delay, value, direction, startValue, decimalPlaces, reduceMotion]);

  return (
    <span
      ref={ref}
      className={cn('inline-block font-mono tabular-nums tracking-tight', className)}
      {...props}
    >
      {reduceMotion ? formatNum(value) : formatNum(startValue)}
    </span>
  );
}
