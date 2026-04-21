import type { VisaRow } from '@/lib/types';

type Flag = {
  key: keyof VisaRow['flags'];
  icon: string;
  label: string;
};

const FLAGS: readonly Flag[] = [
  { key: 'submitPhysicalPassport', icon: '📕', label: 'Submit your passport' },
  { key: 'consulateVisitRequired', icon: '🏛️', label: 'Consulate visit required' },
  { key: 'biometricRequired', icon: '🖐️', label: 'Biometric data required' },
  { key: 'videoCallVerification', icon: '📹', label: 'Video call verification' },
];

export function FlagsStrip({ flags }: { flags: VisaRow['flags'] }) {
  const active = FLAGS.filter((f) => flags[f.key]);

  return (
    <section aria-labelledby="flags-heading">
      <h2
        id="flags-heading"
        className="mb-2 text-xs font-semibold uppercase tracking-wide text-opptra-grey"
      >
        In-person requirements
      </h2>
      {active.length === 0 ? (
        <p className="text-sm text-opptra-grey">
          None — fully digital process. No passport to hand in, no consulate visit, no biometrics.
        </p>
      ) : (
        <ul aria-label="In-person requirements" className="flex flex-wrap gap-2">
          {active.map((f) => (
            <li
              key={f.key}
              className="inline-flex items-center gap-1.5 rounded-full border border-opptra-navy/20 bg-white px-3 py-1 text-sm text-opptra-navy"
            >
              <span aria-hidden="true">{f.icon}</span>
              <span>{f.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
