// Friendly fallback when Notion env vars aren't configured. Shown in place of
// the selector when the options fetch fails, so the app is never a blank page.

export function ConfigError({ reason }: { reason: string }) {
  return (
    <div className="max-w-readable rounded-2xl border border-opptra-grey-light bg-opptra-yellow p-6 text-left">
      <h2 className="mb-2 font-heading text-xl font-semibold text-opptra-navy">
        Configuration needed
      </h2>
      <p className="mb-2 text-sm text-opptra-grey">
        We couldn&rsquo;t reach the Visa Requirements Notion database:
      </p>
      <pre className="mb-3 overflow-x-auto rounded bg-white/60 p-3 text-xs text-opptra-navy">
        {reason}
      </pre>
      <p className="text-sm text-opptra-grey">
        Set <code className="font-mono">NOTION_TOKEN</code> and{' '}
        <code className="font-mono">NOTION_DATABASE_ID</code> in{' '}
        <code className="font-mono">.env.local</code>, then restart the dev server.
      </p>
    </div>
  );
}
