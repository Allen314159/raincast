import Link from "next/link";

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:focus-visible:outline-cyan-400"
        >
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-lg bg-slate-900 text-cyan-400 ring-1 ring-cyan-500/30 dark:bg-slate-900 dark:ring-cyan-400/40"
          >
            <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.75">
              <circle cx="12" cy="12" r="9" className="opacity-35" />
              <circle cx="12" cy="12" r="5" className="opacity-60" />
              <path d="M12 12L18.5 6.5" strokeLinecap="round" />
              <circle cx="12" cy="12" r="1.5" className="fill-current" />
            </svg>
          </span>
          <span className="flex items-baseline gap-2">
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              RainCast
            </span>
            <span className="hidden rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 sm:inline-block dark:border-slate-700 dark:bg-slate-800/80 dark:text-cyan-300">
              convlstm-77000
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation">
          <ul className="flex items-center gap-1 sm:gap-2">
            <li>
              <Link
                href="/"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white dark:focus-visible:outline-cyan-400"
              >
                Events
              </Link>
            </li>
            <li>
              <Link
                href="/history"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white dark:focus-visible:outline-cyan-400"
              >
                History
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
