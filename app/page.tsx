import { ConfigError } from '@/components/ConfigError';
import { Selector } from '@/components/Selector';
import { Wordmark } from '@/components/Wordmark';
import { flagForCitizenship, flagForCountry } from '@/lib/flags';
import { getDatabaseOptions } from '@/lib/notion';

export default async function HomePage() {
  let body: React.ReactNode;

  try {
    const { citizenships, destinations } = await getDatabaseOptions();
    const citizenshipPills = citizenships.map((c) => ({
      name: c.name,
      flag: flagForCitizenship(c.name),
    }));
    const destinationPills = destinations.map((c) => ({
      name: c.name,
      flag: flagForCountry(c.name),
    }));
    body = <Selector citizenships={citizenshipPills} destinations={destinationPills} />;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    body = <ConfigError reason={message} />;
  }

  return (
    <main className="flex min-h-screen flex-col">
      <header className="px-6 pt-6">
        <Wordmark />
      </header>
      <section className="flex flex-1 flex-col items-center justify-center gap-8 px-6 pb-24">
        <h1 className="font-heading text-2xl font-light tracking-tight text-opptra-navy sm:text-3xl">
          Visa Requirements
        </h1>
        {body}
      </section>
    </main>
  );
}
