import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatHeavyRainPercent,
  parseEventDescription,
} from "../../../src/lib/event-metadata";
import {
  formatEventDate,
  formatEventLocalDate,
} from "../../../src/lib/format-date";
import { prisma } from "../../../src/lib/prisma";
import ForecastRunner from "../../components/ForecastRunner";

interface EventPageProps {
  params: Promise<{ slug: string }>;
}

// Resolve slugs dynamically on the server so unknown slugs return HTTP 404 before streaming.
export const dynamic = "force-dynamic";

export default async function EventPage({ params }: EventPageProps) {
  const { slug } = await params;

  let event;
  try {
    event = await prisma.radarEvent.findUnique({ where: { slug } });
  } catch {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-300 bg-red-50 p-6 text-center dark:border-red-800 dark:bg-red-950/50"
      >
        <p className="font-semibold text-red-900 dark:text-red-200">
          Unable to load event
        </p>
        <p className="mt-1 text-sm text-red-800 dark:text-red-300">
          The database is currently unavailable. Please try again later.
        </p>
      </div>
    );
  }

  if (!event) {
    notFound();
  }

  const meta = parseEventDescription(event.description);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:text-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-cyan-400 dark:hover:text-cyan-300 dark:focus-visible:outline-cyan-400"
        >
          <span aria-hidden="true">←</span> All radar events
        </Link>
      </nav>

      <header className="radar-grid-bg rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-cyan-300">
            {event.slug}
          </span>
          {meta.timeBasis && (
            <span
              className={
                meta.isRawVerified
                  ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }
            >
              {meta.timeBasis}
            </span>
          )}
        </div>

        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
          {event.name}
        </h1>

        <dl className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <TelemetryItem label="Start Time (UTC)" value={formatEventDate(event.startTime)} />
          <TelemetryItem label="Local Time (UTC+7)" value={formatEventLocalDate(event.startTime)} />
          <TelemetryItem
            label="Archive Index"
            value={meta.archiveStartIndex !== null ? `Frame #${meta.archiveStartIndex}` : "—"}
          />
          <TelemetryItem
            label="Heavy-Rain Fraction"
            value={formatHeavyRainPercent(meta.heavyRainFraction)}
          />
        </dl>

        {event.description && (
          <p className="mt-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {event.description}
          </p>
        )}
      </header>

      <ForecastRunner slug={event.slug} />
    </>
  );
}

function TelemetryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-slate-50/90 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/70">
      <dt className="font-mono text-[10px] font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-xs font-semibold text-slate-900 tabular-nums sm:text-sm dark:text-slate-100">
        {value}
      </dd>
    </div>
  );
}
