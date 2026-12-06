import Link from "next/link";
import {
  formatHeavyRainPercent,
  heavyRainBarWidthPercent,
  parseEventDescription,
} from "../../src/lib/event-metadata";
import { formatEventDate, formatEventLocalDate } from "../../src/lib/format-date";

interface EventCardProps {
  slug: string;
  name: string;
  startTime: Date | null;
  description: string | null;
  maxHeavyRainFraction?: number;
}

export default function EventCard({
  slug,
  name,
  startTime,
  description,
  maxHeavyRainFraction = 0.08,
}: EventCardProps) {
  const meta = parseEventDescription(description);
  const hasStructuredMeta =
    meta.archiveStartIndex !== null ||
    meta.timeBasis !== null ||
    meta.heavyRainFraction !== null;
  const barWidth = heavyRainBarWidthPercent(
    meta.heavyRainFraction,
    maxHeavyRainFraction,
  );

  return (
    <Link
      href={`/events/${slug}`}
      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-sky-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500/70 dark:focus-visible:outline-cyan-400"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-cyan-300">
            {slug}
          </span>
          {meta.timeBasis && (
            <span
              className={
                meta.isRawVerified
                  ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }
            >
              {meta.isRawVerified ? "Raw-verified time" : "Frame-count derived"}
            </span>
          )}
        </div>

        <h2 className="mt-3 text-base font-semibold tracking-tight text-slate-900 transition-colors group-hover:text-sky-700 dark:text-slate-100 dark:group-hover:text-cyan-300">
          {name}
        </h2>

        <dl className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-slate-600 sm:grid-cols-2 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <dt className="font-mono text-[11px] text-slate-500 uppercase dark:text-slate-400">
              UTC
            </dt>
            <dd className="font-medium text-slate-800 tabular-nums dark:text-slate-200">
              {formatEventDate(startTime)}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="font-mono text-[11px] text-slate-500 uppercase dark:text-slate-400">
              HCMC
            </dt>
            <dd className="tabular-nums text-slate-700 dark:text-slate-300">
              {formatEventLocalDate(startTime)}
            </dd>
          </div>
        </dl>

        {meta.heavyRainFraction !== null && (
          <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50/90 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Heavy-rain fraction (≥10 mm/h)
              </span>
              <span className="font-mono font-semibold text-sky-800 tabular-nums dark:text-cyan-300">
                {formatHeavyRainPercent(meta.heavyRainFraction)}
              </span>
            </div>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-amber-500"
                style={{ width: `${barWidth}%` }}
              />
            </div>
          </div>
        )}

        {!hasStructuredMeta && description && (
          <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
            {description}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
          {meta.archiveStartIndex !== null && (
            <span>idx {meta.archiveStartIndex}</span>
          )}
          {meta.radarProduct && <span>· {meta.radarProduct}</span>}
        </div>
        <span className="font-semibold text-sky-700 transition-transform group-hover:translate-x-0.5 dark:text-cyan-400">
          Inspect &amp; run →
        </span>
      </div>
    </Link>
  );
}
