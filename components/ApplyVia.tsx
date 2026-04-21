export function ApplyVia({ value }: { value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 rounded-lg bg-opptra-yellow px-4 py-3">
      <span aria-hidden="true" className="text-lg leading-none">
        🎫
      </span>
      <p className="text-sm text-opptra-navy">
        <span className="font-semibold">Apply via:</span> {value}
      </p>
    </div>
  );
}
