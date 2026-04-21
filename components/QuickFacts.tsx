import type { VisaRow } from '@/lib/types';

type StatProps = {
  label: string;
  value: string | null;
};

function Stat({ label, value }: StatProps) {
  return (
    <div className="rounded-lg border border-black/[0.07] bg-white px-3 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-opptra-grey/60">
        {label}
      </div>
      <div className="mt-1 font-heading text-base font-semibold text-opptra-navy">
        {value ?? '—'}
      </div>
    </div>
  );
}

export function QuickFacts({ row }: { row: VisaRow }) {
  return (
    <section aria-label="Quick facts" className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="font-heading text-[2rem] font-semibold leading-tight tracking-tight text-opptra-navy">
          {row.visaType ?? '—'}
        </h1>
        {row.entryType ? (
          <span className="rounded-full border border-black/10 px-2.5 py-0.5 text-xs text-opptra-grey">
            {row.entryType}
          </span>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Fee" value={row.visaFee} />
        <Stat label="Processing" value={row.processingTime} />
        <Stat label="Max stay" value={row.maxStay} />
        <Stat label="Validity" value={row.validity} />
      </div>
    </section>
  );
}
