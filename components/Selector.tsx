'use client';

// Orchestrates the two pills on the landing page. When both are picked, we
// push to /{citizenship-slug}/{destination-slug} so the results page can load.

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Pill, type PillOption } from './Pill';
import { toSlug } from '@/lib/slug';

type Props = {
  citizenships: readonly PillOption[];
  destinations: readonly PillOption[];
};

export function Selector({ citizenships, destinations }: Props) {
  const router = useRouter();
  const [citizenship, setCitizenship] = useState<PillOption | null>(null);
  const [destination, setDestination] = useState<PillOption | null>(null);

  function maybeNavigate(c: PillOption | null, d: PillOption | null) {
    if (c && d) {
      router.push(`/${toSlug(c.name)}/${toSlug(d.name)}`);
    }
  }

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="font-heading text-3xl font-light leading-relaxed text-opptra-navy sm:text-4xl">
        I&rsquo;m a{' '}
        <Pill
          label="Nationality"
          placeholder="Select nationality"
          options={citizenships}
          value={citizenship}
          onChange={(opt) => {
            setCitizenship(opt);
            maybeNavigate(opt, destination);
          }}
        />{' '}
        traveling to{' '}
        <Pill
          label="Destination"
          placeholder="Select destination"
          options={destinations}
          value={destination}
          onChange={(opt) => {
            setDestination(opt);
            maybeNavigate(citizenship, opt);
          }}
        />
      </div>
    </div>
  );
}
