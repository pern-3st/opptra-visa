import { notFound } from 'next/navigation';

import { ApplyVia } from '@/components/ApplyVia';
import { Checklist } from '@/components/Checklist';
import { FlagsStrip } from '@/components/FlagsStrip';
import { Footer } from '@/components/Footer';
import { KeyNotes } from '@/components/KeyNotes';
import { LetterAccordion } from '@/components/LetterAccordion';
import { NotFoundCard } from '@/components/NotFoundCard';
import { QuickFacts } from '@/components/QuickFacts';
import { ResultsHeader } from '@/components/ResultsHeader';
import { ResultsSections } from '@/components/ResultsSections';
import { flagForCitizenship, flagForCountry } from '@/lib/flags';
import { formatReviewDate } from '@/lib/format';
import { getDatabaseOptions, getVisaRow } from '@/lib/notion';
import { fromSlug, toSlug } from '@/lib/slug';

type Params = Promise<{ citizenship: string; destination: string }>;

export default async function ResultsPage({ params }: { params: Params }) {
  const { citizenship: citizenshipSlug, destination: destinationSlug } = await params;

  const options = await getDatabaseOptions();

  // Resolve slugs → canonical Notion select names. Unknown slug = not-found.
  const citizenshipName = fromSlug(
    citizenshipSlug,
    options.citizenships.map((o) => o.name),
  );
  const destinationName = fromSlug(
    destinationSlug,
    options.destinations.map((o) => o.name),
  );

  if (!citizenshipName || !destinationName) {
    // Next.js' built-in 404 — keeps behaviour standard for completely unknown
    // segments (e.g. a typo'd /kryptonian/mars that isn't even in the schema).
    notFound();
  }

  const row = await getVisaRow(citizenshipName, destinationName);

  const citizenshipPill = {
    name: citizenshipName,
    flag: flagForCitizenship(citizenshipName),
  };
  const destinationPill = {
    name: destinationName,
    flag: flagForCountry(destinationName),
  };

  if (!row) {
    // Schema knows the pair but no row exists — friendly "ping HR" card.
    return (
      <NotFoundCard
        citizenshipFlag={citizenshipPill.flag}
        citizenshipName={citizenshipName}
        destinationFlag={destinationPill.flag}
        destinationName={destinationName}
      />
    );
  }

  const citizenshipPills = options.citizenships.map((o) => ({
    name: o.name,
    flag: flagForCitizenship(o.name),
  }));
  const destinationPills = options.destinations.map((o) => ({
    name: o.name,
    flag: flagForCountry(o.name),
  }));

  const lastReviewedLabel = formatReviewDate(row.lastReviewed);

  return (
    <main className="min-h-screen">
      <ResultsHeader
        citizenships={citizenshipPills}
        destinations={destinationPills}
        citizenship={citizenshipPill}
        destination={destinationPill}
        lastReviewedLabel={lastReviewedLabel}
      />

      <div className="mx-auto max-w-readable space-y-6 px-4 py-6">
        <ResultsSections>
          <QuickFacts row={row} />
          <FlagsStrip flags={row.flags} />
          <ApplyVia value={row.applyVia} />
          <Checklist
            categories={row.checklists}
            citizenship={citizenshipName}
            destination={destinationName}
          />
          <KeyNotes notes={row.keyNotes} />
          <LetterAccordion templates={row.letterTemplates} />
          <Footer />
        </ResultsSections>
      </div>
    </main>
  );
}

// Helpful per-page metadata for share links.
export async function generateMetadata({ params }: { params: Params }) {
  const { citizenship, destination } = await params;
  const cLabel = citizenship.replace(/-/g, ' ');
  const dLabel = destination.replace(/-/g, ' ');
  // Titlecase each word for display; keeps slugs human-readable even before
  // the row loads (e.g. during streaming).
  const title = `${titleCase(cLabel)} → ${titleCase(dLabel)} · Visa`;
  return {
    title,
    // Ensure regenerated URLs stay consistent with canonical slugs.
    alternates: { canonical: `/${toSlug(cLabel)}/${toSlug(dLabel)}` },
  };
}

function titleCase(s: string): string {
  return s
    .split(' ')
    .map((w) => (w.length ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}
