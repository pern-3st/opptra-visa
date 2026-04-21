'use client';

// Accessible combobox pill. Implements the ARIA 1.2 "combobox with popup"
// pattern using virtual focus via aria-activedescendant: DOM focus stays on
// the search input while the active option is tracked on the listbox.
//
// Keyboard: ↑/↓ move, Home/End jump, Enter selects, Escape closes and returns
// focus to the pill trigger. Typing filters the options.

import { AnimatePresence, motion } from 'framer-motion';
import {
  KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

export type PillOption = {
  name: string;
  flag: string;
};

type Props = {
  label: string;
  placeholder: string;
  options: readonly PillOption[];
  value: PillOption | null;
  onChange: (option: PillOption) => void;
};

export function Pill({ label, placeholder, options, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxRef = useRef<HTMLUListElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const inputId = `${baseId}-input`;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.name.toLowerCase().includes(q));
  }, [options, query]);

  // Reset active when filter changes so arrow keys always start from the top.
  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  // Keep the active option scrolled into view.
  useEffect(() => {
    if (!open || !listboxRef.current) return;
    const el = listboxRef.current.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  // Focus the search input when we open.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  function openAndReset() {
    setQuery('');
    setOpen(true);
  }

  function closeAndReturnFocus() {
    setOpen(false);
    // next tick — otherwise the ref may still be the input.
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function commit(option: PillOption) {
    onChange(option);
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(Math.max(filtered.length - 1, 0));
        break;
      case 'Enter': {
        e.preventDefault();
        const chosen = filtered[activeIndex];
        if (chosen) commit(chosen);
        break;
      }
      case 'Escape':
        e.preventDefault();
        closeAndReturnFocus();
        break;
    }
  }

  function onTriggerKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openAndReset();
    }
  }

  const activeOptionId = filtered[activeIndex]
    ? `${baseId}-opt-${filtered[activeIndex].name}`
    : undefined;

  return (
    <div className="relative inline-block" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => (open ? closeAndReturnFocus() : openAndReset())}
        onKeyDown={onTriggerKeyDown}
        className={[
          'inline-flex items-center gap-2 rounded-full border px-4 py-1.5',
          'font-body text-xl transition-colors',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-opptra-orange focus-visible:ring-offset-2',
          value
            ? 'border-opptra-orange bg-opptra-yellow text-opptra-navy'
            : 'border-opptra-grey-light bg-white text-opptra-grey hover:border-opptra-navy hover:text-opptra-navy',
        ].join(' ')}
      >
        {value ? (
          <>
            <span aria-hidden="true" className="text-2xl">
              {value.flag}
            </span>
            <span className="font-medium">{value.name}</span>
          </>
        ) : (
          <span>{placeholder}</span>
        )}
        <span aria-hidden="true" className="text-sm text-opptra-grey">
          ▾
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute left-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-opptra-grey-light bg-white shadow-xl"
            role="presentation"
          >
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              role="combobox"
              aria-controls={listboxId}
              aria-expanded="true"
              aria-autocomplete="list"
              aria-activedescendant={activeOptionId}
              aria-label={`Search ${label.toLowerCase()}`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type to search…"
              className="w-full border-b border-opptra-grey-light bg-transparent px-4 py-2 text-sm font-body text-opptra-navy placeholder:text-opptra-grey focus:outline-none"
            />
            <ul
              ref={listboxRef}
              id={listboxId}
              role="listbox"
              aria-label={label}
              className="max-h-64 overflow-y-auto py-1"
            >
              {filtered.length === 0 ? (
                <li className="px-4 py-2 text-sm text-opptra-grey">No matches</li>
              ) : (
                filtered.map((option, i) => {
                  const selected = value?.name === option.name;
                  const active = i === activeIndex;
                  return (
                    <li
                      key={option.name}
                      id={`${baseId}-opt-${option.name}`}
                      role="option"
                      aria-selected={selected}
                      data-index={i}
                      onMouseEnter={() => setActiveIndex(i)}
                      onMouseDown={(e) => {
                        // mousedown (not click) so we commit before focus shifts.
                        e.preventDefault();
                        commit(option);
                      }}
                      className={[
                        'flex cursor-pointer items-center gap-3 px-4 py-2 text-sm',
                        active ? 'bg-opptra-yellow text-opptra-navy' : 'text-opptra-navy',
                        selected ? 'font-semibold' : '',
                      ].join(' ')}
                    >
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: active ? 1.1 : 1 }}
                        transition={{ duration: 0.08 }}
                        className="text-xl"
                      >
                        {option.flag}
                      </motion.span>
                      <span>{option.name}</span>
                    </li>
                  );
                })
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live region so screen readers announce selection changes. */}
      <span className="sr-only" aria-live="polite">
        {value ? `${label} selected: ${value.name}` : ''}
      </span>
    </div>
  );
}
