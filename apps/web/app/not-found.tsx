import Link from "next/link";

export default function NotFound() {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="mx-auto my-12 max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <p className="font-mono text-xs font-semibold tracking-widest text-sky-700 uppercase dark:text-cyan-400">
        HTTP 404 · Route Not Found
      </p>
      <h1
        id="not-found-heading"
        className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
      >
        Page not found
      </h1>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
        The page you requested does not exist in RainCast. Return to the curated
        radar events catalog or inspect saved forecast runs.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
        >
          Back to radar events
        </Link>
        <Link
          href="/history"
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          View forecast history
        </Link>
      </div>
    </section>
  );
}
