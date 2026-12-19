export function OpportunityCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-slate-200" />
          <div className="space-y-2">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="h-4 w-44 rounded bg-slate-200" />
          </div>
        </div>
        <div className="h-8 w-8 rounded-xl bg-slate-100" />
      </div>

      <div className="mt-4 flex gap-2">
        <div className="h-5 w-20 rounded-full bg-slate-200" />
        <div className="h-5 w-16 rounded-full bg-slate-100" />
        <div className="h-5 w-24 rounded-full bg-slate-200" />
      </div>

      <div className="mt-4 space-y-2">
        <div className="h-3.5 w-full rounded bg-slate-100" />
        <div className="h-3.5 w-4/5 rounded bg-slate-100" />
      </div>

      <div className="mt-4 flex gap-2">
        <div className="h-5 w-14 rounded bg-slate-100" />
        <div className="h-5 w-16 rounded bg-slate-100" />
        <div className="h-5 w-12 rounded bg-slate-100" />
      </div>

      <div className="mt-5 pt-3 border-t border-slate-100 flex justify-between">
        <div className="h-4 w-28 rounded bg-slate-200" />
        <div className="h-4 w-20 rounded-full bg-slate-100" />
      </div>
    </div>
  )
}

export function OpportunityGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <OpportunityCardSkeleton key={i} />
      ))}
    </div>
  )
}

export function DetailPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 animate-pulse">
      <div className="h-4 w-32 rounded bg-slate-200 mb-6" />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-slate-200" />
          <div className="space-y-2">
            <div className="h-4 w-36 rounded bg-slate-200" />
            <div className="h-7 w-72 rounded bg-slate-200" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-6 w-24 rounded-full bg-slate-200" />
          <div className="h-6 w-20 rounded-full bg-slate-100" />
          <div className="h-6 w-28 rounded-full bg-slate-200" />
        </div>
        <div className="space-y-2.5">
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-3/4 rounded bg-slate-100" />
        </div>
      </div>
    </div>
  )
}
