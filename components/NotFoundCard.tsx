// Friendly "we don't have this pair" card. Shown when either slug is unknown
// or the Notion query returns no row. Never a dead end — always a mailto.

import { Wordmark } from './Wordmark';

type Props = {
  citizenshipFlag: string;
  citizenshipName: string;
  destinationFlag: string;
  destinationName: string;
};

export function NotFoundCard({
  citizenshipFlag,
  citizenshipName,
  destinationFlag,
  destinationName,
}: Props) {
  const subject = encodeURIComponent(
    `Add visa route: ${citizenshipName} → ${destinationName}`,
  );
  return (
    <main className="flex min-h-screen flex-col">
      <header className="px-6 pt-6">
        <Wordmark />
      </header>
      <section className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-24 text-center">
        <div className="font-heading text-5xl">
          <span aria-hidden="true">{citizenshipFlag}</span> →{' '}
          <span aria-hidden="true">{destinationFlag}</span>
        </div>
        <p className="max-w-md font-heading text-xl text-opptra-navy">
          We don&rsquo;t have requirements for{' '}
          <span className="font-semibold">{citizenshipName}</span> →{' '}
          <span className="font-semibold">{destinationName}</span> yet.
        </p>
        <a
          href={`mailto:hr@opptra.com?subject=${subject}`}
          className="inline-flex items-center gap-2 rounded-full bg-opptra-orange px-5 py-2 font-body text-sm font-semibold text-white transition-colors hover:bg-opptra-orange-hover"
        >
          Ping HR to add this route
        </a>
        <a href="/" className="text-xs text-opptra-grey underline hover:text-opptra-navy">
          ← Pick a different pair
        </a>
      </section>
    </main>
  );
}
