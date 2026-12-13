import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ScanOverlayProps {
  active: boolean;
  steps: readonly string[];
  title?: string;
}

/**
 * Lightweight GPU-composited image scan overlay displaying a sweeping beam
 * and progressive 3-stage pipeline telemetry while inference runs.
 */
export function ScanOverlay({
  active,
  steps,
  title = 'Clinical Pipeline Active',
}: ScanOverlayProps) {
  const reduceMotion = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (!active) {
      setActiveStep(0);
      return;
    }
    setActiveStep(0);
    const interval = window.setInterval(() => {
      setActiveStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 650);
    return () => window.clearInterval(interval);
  }, [active, steps.length]);

  if (!active) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-10 flex flex-col justify-between overflow-hidden rounded-[inherit] bg-[#140B24]/60 p-3 backdrop-blur-[2px]"
    >
      {/* Sweeping GPU transform-only scan beam */}
      {!reduceMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          initial={{ transform: 'translateY(-10%)' }}
          animate={{ transform: ['translateY(-10%)', 'translateY(100%)'] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
        >
          <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#A78BFA] to-transparent shadow-[0_0_10px_rgba(167,139,250,0.9)]" />
          <div className="h-10 w-full bg-gradient-to-b from-violet-400/20 to-transparent" />
        </motion.div>
      )}

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#140B24]/85 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
          <Loader2
            className={cn('h-3 w-3 text-[#A78BFA]', !reduceMotion && 'animate-spin')}
            aria-hidden="true"
          />
          <span>{title}</span>
        </span>
      </div>

      <div className="glass-surface relative z-10 space-y-1.5 rounded-xl p-3 text-[11px]">
        {steps.map((label, idx) => {
          const isDone = idx < activeStep;
          const isCurrent = idx === activeStep;
          return (
            <div
              key={label}
              className={cn(
                'flex items-center justify-between gap-2 font-mono transition-colors',
                isDone
                  ? 'text-[#047857] dark:text-[#6EE7B7]'
                  : isCurrent
                  ? 'font-semibold text-foreground'
                  : 'text-muted-foreground opacity-65'
              )}
            >
              <span className="flex items-center gap-2 truncate">
                {isDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : isCurrent ? (
                  <Loader2
                    className={cn(
                      'h-3.5 w-3.5 shrink-0 text-[#6D28D9] dark:text-[#A78BFA]',
                      !reduceMotion && 'animate-spin'
                    )}
                    aria-hidden="true"
                  />
                ) : (
                  <span className="h-2 w-2 mx-0.5 shrink-0 rounded-full bg-muted-foreground/50" aria-hidden="true" />
                )}
                <span className="truncate">{label}</span>
              </span>
              <span className="shrink-0 text-[10px] uppercase">
                {isDone ? 'OK' : isCurrent ? 'RUN' : 'WAIT'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
