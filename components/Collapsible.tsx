'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';

type Props = {
  title: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  variant?: 'default' | 'success';
};

export function Collapsible({
  title,
  trailing,
  children,
  defaultOpen = false,
  variant = 'default',
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  const toggle = () => setOpen((v) => !v);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  }

  return (
    <div
      className={[
        'overflow-hidden rounded-xl border bg-white transition-colors',
        variant === 'success'
          ? 'border-emerald-300 bg-emerald-50/50'
          : 'border-opptra-grey-light',
      ].join(' ')}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
        onKeyDown={onKeyDown}
        className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-semibold text-opptra-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-opptra-orange focus-visible:ring-offset-1"
      >
        <span className="flex-1">{title}</span>
        {trailing}
        <motion.span
          aria-hidden="true"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="inline-block text-xs text-opptra-grey"
        >
          ▾
        </motion.span>
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="content"
            id={contentId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-black/[0.06]">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
