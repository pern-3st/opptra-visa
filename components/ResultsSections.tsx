'use client';

// Thin client wrapper that produces the stagger-fade entrance for the results
// page. Keeps the page itself a server component while only the entrance
// motion is client-side. `prefers-reduced-motion` is honoured via the global
// CSS reset in app/globals.css.

import { motion } from 'framer-motion';
import { Children, type ReactNode } from 'react';

export function ResultsSections({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  return (
    <>
      {items.map((child, i) => (
        <motion.div
          // Index is stable — the list shape doesn't change after mount.
          // eslint-disable-next-line react/no-array-index-key
          key={i}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06, duration: 0.25, ease: 'easeOut' }}
        >
          {child}
        </motion.div>
      ))}
    </>
  );
}
