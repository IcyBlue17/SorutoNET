export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8 sm:px-6">
      <div className="h-4 w-24 animate-pulse rounded bg-neutral-100" />
      <div className="aspect-[1080/452] animate-pulse rounded-xl bg-neutral-100" />
      <div className="h-6 w-1/2 animate-pulse rounded bg-neutral-100" />
      <div className="h-32 animate-pulse rounded-xl bg-neutral-100" />
    </div>
  );
}
