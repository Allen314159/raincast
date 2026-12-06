import type { Metadata } from "next";
import Link from "next/link";

import {
  formatHistoryDate,
  getCsiAt30,
  summarizeHistoryRuns,
} from "../../src/lib/history";
import { prisma } from "../../src/lib/prisma";
import { eventSlugSchema } from "../../src/lib/schemas";

export const metadata: Metadata = {
  title: "Forecast History | RainCast",
  description: "Saved RainCast forecast runs.",
};

// Query fresh saved runs on each request.
export const dynamic = "force-dynamic";

const HISTORY_LIMIT = 50;

interface HistoryPageProps {
  searchParams: Promise<{ event?: string | string[] }>;
}

interface HistoryRun {
  id: string;
  createdAt: Date;
  latencyMs: number;
  modelVersion: string;
  csiConvlstm: unknown;
  csiPersist: unknown;
  event: { name: string; slug: string };
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const rawEvent = (await searchParams).event;
  const parsedEvent = eventSlugSchema.safeParse(
    typeof rawEvent === "string" ? rawEvent : undefined,
  );
  const invalidFilter = rawEvent !== undefined && !parsedEvent.success;
  const eventSlug = parsedEvent.success ? parsedEvent.data : undefined;
  let filterEvent: { id: string; name: string; slug: string } | null = null;
  let runs: HistoryRun[] = [];

  try {
    filterEvent = eventSlug
      ? await prisma.radarEvent.findUnique({ where: { slug: eventSlug } })
      : null;

    runs =
      filterEvent || !eventSlug
        ? await prisma.forecast.findMany({
            where: filterEvent ? { eventId: filterEvent.id } : undefined,
            include: {
              event: { select: { name: true, slug: true } },
            },
            orderBy: { createdAt: "desc" },
            take: HISTORY_LIMIT,
          })
        : [];
  } catch {
    return <DatabaseError />;
  }

  const summary = summarizeHistoryRuns(runs);

  return (
    <>
      <header className="radar-grid-bg rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <p className="font-mono text-xs font-semibold tracking-widest text-sky-700 uppercase dark:text-cyan-400">
          PostgreSQL Run Telemetry
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
          Forecast History
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          Showing up to {HISTORY_LIMIT} most recent saved forecast runs with +30
          min heavy-rain CSI scores.
        </p>
      </header>

      {invalidFilter && (
        <p
          role="status"
          className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200"
        >
          The event filter was invalid and was ignored.
        </p>
      )}

      {eventSlug && filterEvent && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-sm text-slate-800 dark:border-cyan-900/70 dark:bg-slate-900 dark:text-slate-200">
          <span>
            Filtered by event:{" "}
            <strong className="font-semibold text-slate-950 dark:text-white">
              {filterEvent.name}
            </strong>{" "}
            <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-cyan-300">
              {filterEvent.slug}
            </code>
          </span>
          <Link
            href="/history"
            className="font-semibold text-sky-700 underline hover:text-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-cyan-400 dark:hover:text-cyan-300"
          >
            Clear filter
          </Link>
        </div>
      )}

      {runs.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <KpiCard label="Shown Runs" value={String(summary.totalRuns)} />
          <KpiCard
            label="Latest Model"
            value={summary.latestModelVersion ?? "—"}
            mono
          />
          <KpiCard
            label="Median +30m CSI"
            value={formatCsiNumber(summary.medianCsiConvlstm30)}
            mono
            accent
          />
          <KpiCard
            label="Best +30m CSI"
            value={formatCsiNumber(summary.bestCsiConvlstm30)}
            mono
          />
          <KpiCard
            label="Median Latency"
            value={
              summary.medianLatencyMs !== null
                ? `${summary.medianLatencyMs} ms`
                : "—"
            }
            mono
          />
        </dl>
      )}

      {eventSlug && !filterEvent ? (
        <EmptyState message={`No runs found for event "${eventSlug}".`} />
      ) : runs.length === 0 ? (
        <EmptyState message="No runs yet" />
      ) : (
        <HistoryTable runs={runs} />
      )}
    </>
  );
}

function KpiCard({
  label,
  value,
  mono = false,
  accent = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <dt className="font-mono text-[10px] font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
        {label}
      </dt>
      <dd
        className={`mt-1 text-base font-bold tabular-nums sm:text-lg ${
          mono ? "font-mono" : ""
        } ${
          accent
            ? "text-sky-700 dark:text-cyan-400"
            : "text-slate-900 dark:text-slate-100"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function DatabaseError() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
        Forecast History
      </h1>
      <div
        role="alert"
        className="mt-6 rounded-xl border border-red-300 bg-red-50 p-6 text-center dark:border-red-800 dark:bg-red-950/50"
      >
        <p className="font-semibold text-red-900 dark:text-red-200">
          Unable to load forecast history
        </p>
        <p className="mt-1 text-sm text-red-800 dark:text-red-300">
          The database is currently unavailable. Please try again later.
        </p>
      </div>
    </>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">
        {message}
      </p>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        <Link
          href="/"
          className="font-semibold text-sky-700 underline hover:text-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-cyan-400 dark:hover:text-cyan-300"
        >
          Browse events
        </Link>{" "}
        to run a forecast.
      </p>
    </div>
  );
}

function HistoryTable({ runs }: { runs: HistoryRun[] }) {
  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
        <caption className="sr-only">Forecast runs, newest first</caption>
        <thead className="border-b border-slate-200 bg-slate-100 text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100">
          <tr>
            <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-wider uppercase">
              Event
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-wider uppercase">
              Created (UTC)
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-wider uppercase">
              Latency (ms)
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-wider uppercase">
              Model version
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-wider uppercase">
              CSI +30 ConvLSTM
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-wider uppercase">
              CSI +30 Persistence
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
          {runs.map((run) => {
            const convlstm30 = getCsiAt30(run.csiConvlstm);
            const persist30 = getCsiAt30(run.csiPersist);
            const convlstmLeads =
              convlstm30 !== null &&
              persist30 !== null &&
              convlstm30 > persist30;

            return (
              <tr
                key={run.id}
                className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
              >
                <th scope="row" className="px-4 py-3 font-medium">
                  <Link
                    href={`/events/${run.event.slug}`}
                    className="font-semibold text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-cyan-400"
                  >
                    {run.event.name}
                  </Link>
                </th>
                <td className="px-4 py-3 text-slate-600 tabular-nums dark:text-slate-300">
                  <time dateTime={run.createdAt.toISOString()}>
                    {formatHistoryDate(run.createdAt)}
                  </time>
                </td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums">
                  {run.latencyMs}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-300">
                    {run.modelVersion}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums">
                  <span
                    className={
                      convlstmLeads
                        ? "inline-block rounded-md bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-300"
                        : "inline-block rounded-md bg-sky-100 px-2 py-0.5 font-semibold text-sky-900 dark:bg-sky-950/70 dark:text-cyan-300"
                    }
                  >
                    {formatCsiNumber(convlstm30)}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums">
                  <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 font-medium text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                    {formatCsiNumber(persist30)}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function formatCsiNumber(value: number | null): string {
  return value === null ? "—" : value.toFixed(3);
}
