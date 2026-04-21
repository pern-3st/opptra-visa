'use client';

// Route-level error boundary. Catches Notion failures (rate limit, auth,
// malformed row caught by zod) and renders a friendly "ping HR" card rather
// than a 500. Per Next.js contract, this must be a client component and
// receive { error, reset }.

import { useEffect } from 'react';

import { Wordmark } from '@/components/Wordmark';

type Props = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ResultsError({ error, reset }: Props) {
  useEffect(() => {
    // Logged client-side so operators can grab it from the browser console.
    // Server-side, Next.js already logs the underlying error.
    // eslint-disable-next-line no-console
    console.error('Visa results error:', error);
  }, [error]);

  const subject = encodeURIComponent('Visa requirements — error loading row');
  const body = encodeURIComponent(
    `Hi HR,\n\nI hit an error loading a visa row.\n\nDetails: ${error.message}\n\n(digest: ${error.digest ?? 'n/a'})`,
  );

  return (
    <main className="flex min-h-screen flex-col">
      <header className="px-6 pt-6">
        <Wordmark />
      </header>
      <section className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-24 text-center">
        <div aria-hidden="true" className="text-5xl">
          ⚠️
        </div>
        <div className="max-w-md space-y-2">
          <h1 className="font-heading text-2xl font-light text-opptra-navy">
            Something went wrong loading this route
          </h1>
          <p className="text-sm text-opptra-grey">
            The Notion entry might be missing fields or temporarily unreachable.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-full bg-opptra-orange px-5 py-2 font-body text-sm font-semibold text-white transition-colors hover:bg-opptra-orange-hover"
          >
            Try again
          </button>
          <a
            href={`mailto:hr@opptra.com?subject=${subject}&body=${body}`}
            className="inline-flex items-center gap-2 rounded-full border border-opptra-grey-light px-5 py-2 font-body text-sm font-semibold text-opptra-navy transition-colors hover:border-opptra-navy"
          >
            Message HR
          </a>
        </div>
        <a href="/" className="text-xs text-opptra-grey underline hover:text-opptra-navy">
          ← Pick a different pair
        </a>
      </section>
    </main>
  );
}
