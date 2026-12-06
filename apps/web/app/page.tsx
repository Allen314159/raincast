import { Suspense } from "react";
import type { RadarEvent } from "@prisma/client";
import { parseEventDescription } from "../src/lib/event-metadata";
import { prisma } from "../src/lib/prisma";
import EventCard from "./components/EventCard";

// Always query PostgreSQL at request time so image builds without a database never cache an error state.
export const dynamic = "force-dynamic";

export default function EventsPage() {
  return (
    <>
      <section className="radar-grid-bg rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <p className="font-mono text-xs font-semibold tracking-widest text-sky-700 uppercase dark:text-cyan-400">
          Nha Be C-Band Radar · Ho Chi Minh City
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
          Radar Events
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
          Select a curated May 2023 precipitation window to run the{" "}
          <strong className="font-semibold text-slate-900 dark:text-slate-100">
            ConvLSTM baseline
          </strong>{" "}
          and compare six 10-minute forecast frames against observed ground truth
          and a persistence baseline.
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <SpecChip label="Model Grid" value="512 × 512 px" />
          <SpecChip label="Forecast Horizon" value="+10 .. +60 min (6 steps)" />
          <SpecChip label="Heavy-Rain Gate" value="R ≥ 10 mm/h (34.0 dBZ)" />
          <SpecChip label="Served Checkpoint" value="convlstm-77000" />
        </dl>
      </section>

      <Suspense fallback={<EventsGridSkeleton />}>
        <EventsList />
      </Suspense>

      <AboutSection />
    </>
  );
}

async function EventsList() {
  let events: RadarEvent[] = [];
  let dbError = false;

  try {
    events = await prisma.radarEvent.findMany({
      orderBy: { startTime: "desc" },
    });
  } catch {
    dbError = true;
  }

  if (dbError) {
    return (
      <div
        role="alert"
        className="mt-6 rounded-xl border border-red-300 bg-red-50 p-6 text-center dark:border-red-800 dark:bg-red-950/50"
      >
        <p className="font-semibold text-red-900 dark:text-red-200">
          Unable to load events
        </p>
        <p className="mt-1 text-sm text-red-800 dark:text-red-300">
          The database is currently unavailable. Please try again later.
        </p>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="font-semibold text-slate-800 dark:text-slate-200">
          No events available
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          No radar events have been added yet. Seed the database to get started.
        </p>
      </div>
    );
  }

  const fractions = events
    .map((event) => parseEventDescription(event.description).heavyRainFraction)
    .filter((value): value is number => value !== null && value > 0);
  const maxHeavyRainFraction =
    fractions.length > 0 ? Math.max(...fractions) : 0.08;

  return (
    <section aria-label="Curated radar events" className="mt-7">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">
          Curated Windows ({events.length})
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Ordered newest first · Heavy-rain bars scaled to heaviest catalog window
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {events.map((event) => (
          <EventCard
            key={event.slug}
            slug={event.slug}
            name={event.name}
            startTime={event.startTime}
            description={event.description}
            maxHeavyRainFraction={maxHeavyRainFraction}
          />
        ))}
      </div>
    </section>
  );
}

function EventsGridSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading radar events"
      className="mt-7 grid gap-4 sm:grid-cols-2"
    >
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex justify-between">
            <div className="h-5 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-4 h-12 w-full animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70" />
        </div>
      ))}
    </div>
  );
}

function SpecChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-slate-50/90 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/70">
      <dt className="font-mono text-[10px] font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-xs font-semibold text-slate-900 sm:text-sm dark:text-slate-100">
        {value}
      </dd>
    </div>
  );
}

function AboutSection() {
  return (
    <section
      className="mt-10 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      aria-labelledby="about-heading"
    >
      <h2
        id="about-heading"
        className="text-base font-semibold text-slate-900 dark:text-slate-100"
      >
        About &amp; Model Limitations
      </h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
        <li>
          This demo serves only the <strong>ConvLSTM baseline</strong> model
          (not the thesis U-Net + Transformer model).
        </li>
        <li>
          The checkpoint served is <strong>77000</strong>. Thesis numbers refer
          to a different checkpoint (89000) and a different evaluation pipeline;
          they are not directly comparable.
        </li>
        <li>
          Over-prediction of heavy rain is expected: aggregate BIAS measured at{" "}
          <span className="font-mono">1.80–2.60</span> across lead times on May
          2023 archive windows (see{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800 dark:bg-slate-800 dark:text-slate-200">
            docs/RESULTS.md
          </code>
          ).
        </li>
        <li>
          Evaluation uses Singapore Z–R (<span className="font-mono">Z = 61.75·R^1.61</span>)
          with heavy-rain threshold <span className="font-mono">R ≥ 10 mm/h</span>{" "}
          (<span className="font-mono">34.0 dBZ</span>, normalised{" "}
          <span className="font-mono">0.6287</span>) and decoding{" "}
          <span className="font-mono">dBZ = 70x − 10</span>.
        </li>
      </ul>
    </section>
  );
}
