'use client';

// Interactive checklist — replaces ChecklistStatic. State lives in
// localStorage keyed by Notion block ID under a route-scoped namespace so
// ticks follow the URL (`/indian/singapore` has its own keyspace). SSR renders
// every item unchecked; we hydrate from storage in useEffect to avoid
// hydration mismatches (deliberate unchecked-flash on first paint is OK).

import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { Collapsible } from './Collapsible';
import { toSlug } from '@/lib/slug';
import type { ChecklistCategory } from '@/lib/types';

type Props = {
  categories: readonly ChecklistCategory[];
  citizenship: string;
  destination: string;
};

// Top-level schemaVersion lets us invalidate all saved state if the storage
// shape ever changes without needing to touch every key individually.
const SCHEMA_VERSION = 1;

type StoredShape = {
  schemaVersion: number;
  ticks: Record<string, true>;
};

function storageKey(citizenship: string, destination: string): string {
  return `visa-checklist:${toSlug(citizenship)}:${toSlug(destination)}`;
}

function loadTicks(key: string): Record<string, true> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<StoredShape>;
    if (parsed?.schemaVersion !== SCHEMA_VERSION) return {};
    return parsed.ticks ?? {};
  } catch {
    return {};
  }
}

function saveTicks(key: string, ticks: Record<string, true>) {
  if (typeof window === 'undefined') return;
  try {
    const payload: StoredShape = { schemaVersion: SCHEMA_VERSION, ticks };
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Quota / private-mode — silently drop.
  }
}

export function Checklist({ categories, citizenship, destination }: Props) {
  const key = useMemo(
    () => storageKey(citizenship, destination),
    [citizenship, destination],
  );
  // Start empty so SSR and first client render agree.
  const [ticks, setTicks] = useState<Record<string, true>>({});

  useEffect(() => {
    setTicks(loadTicks(key));
  }, [key]);

  const toggle = useCallback(
    (id: string) => {
      setTicks((prev) => {
        const next = { ...prev };
        if (next[id]) delete next[id];
        else next[id] = true;
        saveTicks(key, next);
        return next;
      });
    },
    [key],
  );

  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="docs-heading" className="space-y-3">
      <h2
        id="docs-heading"
        className="font-heading text-lg font-semibold text-opptra-navy"
      >
        Document checklists
      </h2>
      {categories.map((cat) => {
        const total = cat.items.length;
        const done = cat.items.reduce((n, item) => n + (ticks[item.id] ? 1 : 0), 0);
        const complete = total > 0 && done === total;
        return (
          <Collapsible
            key={cat.name}
            defaultOpen
            variant={complete ? 'success' : 'default'}
            title={cat.name}
            trailing={
              <span className="inline-flex items-center gap-2 text-xs font-normal text-opptra-grey">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={done}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.15 }}
                    className="tabular-nums"
                  >
                    {done}
                  </motion.span>
                </AnimatePresence>
                <span className="tabular-nums">/ {total}</span>
              </span>
            }
          >
            <ul className="space-y-1 px-4 py-3">
              {cat.items.map((item) => {
                const ticked = Boolean(ticks[item.id]);
                return (
                  <li key={item.id}>
                    <label className="flex cursor-pointer select-none items-start gap-2 rounded-md px-1 py-1.5 text-sm hover:bg-opptra-yellow/50">
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: ticked ? [1, 1.2, 1] : 1 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 20, duration: 0.2 }}
                        className={[
                          'mt-0.5 inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border',
                          ticked
                            ? 'border-opptra-orange bg-opptra-orange text-white'
                            : 'border-opptra-grey-light bg-white',
                        ].join(' ')}
                      >
                        {ticked ? (
                          <svg
                            viewBox="0 0 12 12"
                            className="h-3 w-3"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M2 6.5L5 9.5L10 3.5" />
                          </svg>
                        ) : null}
                      </motion.span>
                      <input
                        type="checkbox"
                        checked={ticked}
                        onChange={() => toggle(item.id)}
                        className="sr-only"
                      />
                      <span
                        className={[
                          'flex-1',
                          ticked ? 'text-opptra-grey line-through' : 'text-opptra-navy',
                        ].join(' ')}
                      >
                        {item.label}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </Collapsible>
        );
      })}
    </section>
  );
}
