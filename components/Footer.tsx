// Results-page footer — quiet "Something wrong? Message HR." line.
// Per the plan, using mailto: for now.

export function Footer() {
  return (
    <footer className="mt-10 border-t border-opptra-grey-light pt-4 text-center text-xs text-opptra-grey">
      Something wrong?{' '}
      <a
        href="mailto:hr@opptra.com?subject=Visa%20requirements%20fix"
        className="underline hover:text-opptra-orange"
      >
        Message HR
      </a>
      .
    </footer>
  );
}
