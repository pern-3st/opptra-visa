'use client';

// Sticky compact header on the results page. Renders the two pills and an
// arrow; changing a pill does router.replace so Back and share-links stay
// consistent (per the plan).

import { useRouter } from 'next/navigation';

import { Pill, type PillOption } from './Pill';
import { toSlug } from '@/lib/slug';

type Props = {
  citizenships: readonly PillOption[];
  destinations: readonly PillOption[];
  citizenship: PillOption;
  destination: PillOption;
  lastReviewedLabel: string | null;
};

export function ResultsHeader({
  citizenships,
  destinations,
  citizenship,
  destination,
  lastReviewedLabel,
}: Props) {
  const router = useRouter();

  function goTo(c: PillOption, d: PillOption) {
    router.replace(`/${toSlug(c.name)}/${toSlug(d.name)}`);
  }

  return (
    <div className="sticky top-0 z-40 border-b border-opptra-grey-light bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-readable flex-wrap items-center gap-3 px-4 py-3">
        <Pill
          label="Nationality"
          placeholder="Select nationality"
          options={citizenships}
          value={citizenship}
          onChange={(c) => goTo(c, destination)}
        />
        <span aria-hidden="true" className="text-opptra-grey">
          →
        </span>
        <Pill
          label="Destination"
          placeholder="Select destination"
          options={destinations}
          value={destination}
          onChange={(d) => goTo(citizenship, d)}
        />
        {lastReviewedLabel ? (
          <span className="ml-auto text-xs text-opptra-grey">
            Last reviewed {lastReviewedLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}
