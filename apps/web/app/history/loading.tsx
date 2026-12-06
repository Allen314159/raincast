export default function HistoryLoading() {
  return (
    <div aria-busy="true" aria-label="Loading forecast history">
      <div className="space-y-2">
        <div className="h-3 w-36 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-8 w-56 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-3 h-6 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-11 bg-slate-100 dark:bg-slate-800/80" />
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center gap-4 px-4 py-3.5">
              <div className="h-4 w-44 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
