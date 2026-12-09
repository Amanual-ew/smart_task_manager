'use client';

export function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
      <div className="mt-3 h-7 w-16 animate-pulse rounded bg-slate-200" />
    </div>
  );
}

export function TaskRowSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
      </div>
      <div className="mt-3 h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
    </div>
  );
}
