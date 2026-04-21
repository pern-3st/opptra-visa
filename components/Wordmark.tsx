// Small Opptra wordmark shown top-left on every page.
// Uses the hosted SVG from the branding skill so we always have the correct
// mark. Height is deliberately quiet — it isn't the focus.

export function Wordmark() {
  return (
    <a
      href="/"
      aria-label="Opptra home"
      className="inline-flex items-center gap-2 text-opptra-navy hover:opacity-80"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://cdn.prod.website-files.com/67a44396c211269f785f9dfe/67a4a8650573be9ae072ae9e_Opptra-logo.svg"
        alt="Opptra"
        className="h-6 w-auto"
      />
    </a>
  );
}
