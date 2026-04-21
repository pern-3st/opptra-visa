'use client';

// Interactive letter-templates accordion — replaces LetterAccordionStatic.
// Each template has a Copy button that morphs to "Copied ✓" for 1.5s.

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

import { Collapsible } from './Collapsible';
import type { LetterTemplate } from '@/lib/types';

type CopyState = 'idle' | 'done' | 'failed';

// Fallback for non-secure contexts / browsers without Clipboard API.
function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function CopyButton({ body }: { body: string }) {
  const [state, setState] = useState<CopyState>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function onClick(e: React.MouseEvent<HTMLButtonElement>) {
    // The button sits inside <summary>; stop it from toggling the accordion.
    e.preventDefault();
    e.stopPropagation();

    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(body);
        ok = true;
      } else {
        ok = legacyCopy(body);
      }
    } catch {
      ok = legacyCopy(body);
    }

    setState(ok ? 'done' : 'failed');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setState('idle'), 1500);
  }

  const label =
    state === 'done' ? 'Copied ✓' : state === 'failed' ? 'Copy failed' : 'Copy';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-live="polite"
      className={[
        'ml-2 inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-opptra-orange focus-visible:ring-offset-1',
        state === 'done'
          ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
          : state === 'failed'
            ? 'border-red-300 bg-red-50 text-red-700'
            : 'border-opptra-grey-light bg-white text-opptra-navy hover:border-opptra-orange hover:text-opptra-orange',
      ].join(' ')}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={state}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25, duration: 0.15 }}
          className="inline-block"
        >
          {label}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export function LetterAccordion({
  templates,
}: {
  templates: readonly LetterTemplate[];
}) {
  if (templates.length === 0) return null;
  return (
    <section aria-labelledby="letters-heading" className="space-y-2">
      <h2
        id="letters-heading"
        className="font-heading text-lg font-semibold text-opptra-navy"
      >
        Letter templates
      </h2>
      {templates.map((t) => (
        <Collapsible
          key={t.id}
          title={t.name}
          trailing={<CopyButton body={t.body} />}
        >
          <pre className="whitespace-pre-wrap bg-opptra-yellow/40 px-4 py-3 font-mono text-xs leading-relaxed text-opptra-navy">
            {t.body}
          </pre>
        </Collapsible>
      ))}
    </section>
  );
}
