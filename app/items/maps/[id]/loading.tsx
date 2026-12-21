export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
      <div className="h-4 w-24 animate-pulse rounded bg-neutral-100" />
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="aspect-[4/3] animate-pulse rounded-xl bg-neutral-100" />
        <div className="space-y-3">
          <div className="h-7 w-1/2 animate-pulse rounded bg-neutral-100" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-neutral-100" />
          <div className="h-28 animate-pulse rounded-xl bg-neutral-100" />
        </div>
      </div>
    </div>
  );
}
