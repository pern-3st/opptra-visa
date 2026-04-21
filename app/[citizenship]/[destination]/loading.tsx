// Shimmer skeleton shown while the results page streams. Matches the final
// shape: sticky header, 5-card quick-facts grid, flag strip, apply-via bar,
// three checklist blocks, letter templates. No spinners — shape is the cue.

const SHIMMER =
  'animate-shimmer bg-[length:200%_100%] bg-gradient-to-r from-opptra-grey-light/40 via-white to-opptra-grey-light/40';

function Bar({ className = '' }: { className?: string }) {
  return <div className={`rounded ${SHIMMER} ${className}`} aria-hidden="true" />;
}

function Card({ className = '' }: { className?: string }) {
  return (
    <div
      className={`rounded-xl border border-opptra-grey-light bg-white p-3 ${className}`}
      aria-hidden="true"
    >
      <Bar className="h-2 w-1/2" />
      <Bar className="mt-3 h-4 w-3/4" />
    </div>
  );
}

export default function Loading() {
  return (
    <main className="min-h-screen" aria-busy="true" aria-label="Loading visa requirements">
      {/* Sticky header placeholder */}
      <div className="sticky top-0 z-40 border-b border-opptra-grey-light bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-readable items-center gap-3 px-4 py-3">
          <Bar className="h-8 w-40" />
          <Bar className="h-4 w-4" />
          <Bar className="h-8 w-40" />
          <Bar className="ml-auto h-3 w-28" />
        </div>
      </div>

      <div className="mx-auto max-w-readable space-y-6 px-4 py-6">
        {/* Quick facts — 2 cols mobile, 5 cols sm+ */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} />
          ))}
        </div>

        {/* Flags strip */}
        <div className="flex gap-2">
          <Bar className="h-7 w-36" />
          <Bar className="h-7 w-28" />
          <Bar className="h-7 w-32" />
        </div>

        {/* Apply via */}
        <Bar className="h-12 w-full" />

        {/* Checklists (3 blocks) */}
        <div className="space-y-3">
          <Bar className="h-5 w-40" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-opptra-grey-light bg-white p-4"
            >
              <Bar className="h-4 w-48" />
              <div className="mt-3 space-y-2">
                <Bar className="h-3 w-full" />
                <Bar className="h-3 w-5/6" />
                <Bar className="h-3 w-4/6" />
              </div>
            </div>
          ))}
        </div>

        {/* Letter templates */}
        <div className="space-y-2">
          <Bar className="h-5 w-36" />
          <Bar className="h-11 w-full" />
          <Bar className="h-11 w-full" />
        </div>
      </div>
    </main>
  );
}
