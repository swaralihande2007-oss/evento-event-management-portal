export function EventCardSkeleton() {
  return (
    <div className="surface-card overflow-hidden p-4">
      <div className="h-48 w-full animate-pulse rounded-2xl bg-lavender-100" />
      <div className="mt-4 space-y-2.5">
        <div className="h-4 w-24 animate-pulse rounded-full bg-lavender-100" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-lavender-100" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-lavender-100" />
        <div className="flex justify-between pt-3">
          <div className="h-5 w-16 animate-pulse rounded bg-lavender-100" />
          <div className="h-9 w-24 animate-pulse rounded-xl bg-lavender-100" />
        </div>
      </div>
    </div>
  );
}

export function PageLoader({ label = 'Loading experiences...' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 py-16">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-lavender border-t-lilac-600" />
      <p className="text-sm font-medium text-plum-500">{label}</p>
    </div>
  );
}
