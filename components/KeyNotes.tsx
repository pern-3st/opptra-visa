// Key Notes — Notion callouts rendered as amber-bordered warning cards.

import type { KeyNote } from '@/lib/types';

export function KeyNotes({ notes }: { notes: readonly KeyNote[] }) {
  if (notes.length === 0) return null;
  return (
    <section aria-labelledby="key-notes-heading" className="space-y-2">
      <h2
        id="key-notes-heading"
        className="font-heading text-lg font-semibold text-opptra-navy"
      >
        Key notes
      </h2>
      <ul className="space-y-2">
        {notes.map((note) => (
          <li
            key={note.id}
            className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3"
          >
            <span aria-hidden="true" className="text-xl leading-6">
              {note.icon ?? '⚠️'}
            </span>
            <p className="text-sm leading-relaxed text-opptra-navy">{note.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
