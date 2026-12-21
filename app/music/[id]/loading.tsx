export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
      <div className="h-4 w-32 animate-pulse rounded bg-neutral-100" />
      <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
        <div className="aspect-square w-40 animate-pulse rounded-lg bg-neutral-100" />
        <div className="space-y-3">
          <div className="h-6 w-2/3 animate-pulse rounded bg-neutral-100" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-neutral-100" />
          <div className="h-24 animate-pulse rounded-xl bg-neutral-100" />
        </div>
      </div>
    </div>
  );
}
