import React, { useEffect, useMemo, useState, type ComponentPropsWithoutRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function AnimatedListItem({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
      transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 32 }}
      layout
      className="w-full"
    >
      {children}
    </motion.div>
  );
}

export interface AnimatedListProps extends ComponentPropsWithoutRef<'div'> {
  children: React.ReactNode;
  delay?: number;
}

export const AnimatedList = React.memo(
  ({ children, className, delay = 450, ...props }: AnimatedListProps) => {
    const reduceMotion = useReducedMotion();
    const childrenArray = useMemo(() => React.Children.toArray(children), [children]);
    const [index, setIndex] = useState(reduceMotion ? Math.max(0, childrenArray.length - 1) : 0);

    useEffect(() => {
      if (reduceMotion) {
        setIndex(Math.max(0, childrenArray.length - 1));
        return;
      }
      if (index >= childrenArray.length - 1) return;
      const timer = setTimeout(() => {
        setIndex((prev) => Math.min(prev + 1, childrenArray.length - 1));
      }, delay);
      return () => clearTimeout(timer);
    }, [index, delay, childrenArray.length, reduceMotion]);

    const itemsToShow = useMemo(
      () => childrenArray.slice(0, index + 1),
      [index, childrenArray]
    );

    return (
      <div className={cn('flex flex-col gap-2.5', className)} {...props}>
        <AnimatePresence>
          {itemsToShow.map((item, idx) => (
            <AnimatedListItem key={(item as React.ReactElement)?.key ?? idx}>
              {item}
            </AnimatedListItem>
          ))}
        </AnimatePresence>
      </div>
    );
  }
);

AnimatedList.displayName = 'AnimatedList';
