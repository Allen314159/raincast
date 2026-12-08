"use client";

import { useState } from "react";
import {
  buildChartPath,
  buildChartPoints,
  compareMetricModels,
  formatMetric,
  forecastErrorMessage,
  type MetricKey,
} from "../../src/lib/forecast-ui";
import {
  errorResponseSchema,
  forecastResponseSchema,
  type ForecastResponse,
} from "../../src/lib/schemas";

interface ForecastRunnerProps {
  slug: string;
}

type RunnerState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; forecast: ForecastResponse }
  | { status: "error"; message: string };

const COLOR_STOPS = [
  { dbz: -10, label: "-10", color: "#000000" },
  { dbz: 5, label: "5", color: "#2850a0" },
  { dbz: 15, label: "15", color: "#00aadc" },
  { dbz: 25, label: "25", color: "#00be50" },
  { dbz: 34.0063696, label: "34", color: "#ffeb00" },
  { dbz: 45, label: "45", color: "#ff6400" },
  { dbz: 60, label: "60", color: "#b40000" },
] as const; // must match services/inference/app/render.py

const HEAVY_RAIN_DBZ_PERCENT = ((34.0063696 + 10) / 70) * 100;

const CHART_WIDTH = 600;
const CHART_HEIGHT = 240;
const GRID_TICKS = [1, 0.75, 0.5, 0.25, 0] as const;

export default function ForecastRunner({ slug }: ForecastRunnerProps) {
  const [state, setState] = useState<RunnerState>({ status: "idle" });
  const [leadIndex, setLeadIndex] = useState(2);

  async function runForecast() {
    setState({ status: "loading" });

    try {
      const response = await fetch("/api/forecasts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventId: slug }),
      });
      const body: unknown = await response.json();

      if (!response.ok) {
        const parsedError = errorResponseSchema.safeParse(body);
        setState({
          status: "error",
          message: parsedError.success
            ? parsedError.data.error.message
            : forecastErrorMessage(response.status),
        });
        return;
      }

      const parsedForecast = forecastResponseSchema.safeParse(body);
      if (!parsedForecast.success) {
        setState({ status: "error", message: forecastErrorMessage(502) });
        return;
      }

      setState({ status: "success", forecast: parsedForecast.data });
    } catch {
      setState({ status: "error", message: forecastErrorMessage(503) });
    }
  }

  return (
    <section className="mt-7" aria-labelledby="forecast-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="forecast-heading"
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Forecast Workbench
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            6 input frames (t−50..t0) → 6 predicted frames (+10..+60 min) ·
            Heavy-rain verification at R ≥ 10 mm/h
          </p>
        </div>

        <button
          type="button"
          onClick={runForecast}
          disabled={state.status === "loading"}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 dark:focus-visible:outline-cyan-400"
        >
          {state.status === "loading"
            ? "Running forecast…"
            : state.status === "success"
              ? "Re-run ConvLSTM Forecast"
              : "Run ConvLSTM Forecast"}
        </button>
      </div>

      {state.status === "idle" && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Run the <strong>ConvLSTM baseline</strong> on this 512×512 radar
            sequence to generate synchronized <strong>Observed</strong>,{" "}
            <strong>ConvLSTM</strong>, and <strong>Persistence</strong> radar
            frames and per-lead categorical verification scores (CSI, POD, FAR,
            BIAS). CPU inference typically takes a few seconds.
          </p>
        </div>
      )}

      {state.status === "loading" && (
        <div
          className="mt-5 flex flex-col items-center gap-4 rounded-xl border border-sky-200 bg-sky-50/70 p-8 text-center sm:flex-row sm:text-left dark:border-cyan-900/70 dark:bg-slate-900"
          role="status"
        >
          <div
            className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-slate-900 ring-1 ring-cyan-500/40"
            aria-hidden="true"
          >
            <svg viewBox="0 0 48 48" className="size-12">
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke="#0891b2"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <circle
                cx="24"
                cy="24"
                r="12"
                fill="none"
                stroke="#0891b2"
                strokeOpacity="0.45"
                strokeWidth="1.25"
              />
              <g className="animate-radar-sweep origin-center">
                <path
                  d="M24 24 L24 4 A20 20 0 0 1 41.3 14 Z"
                  fill="#22d3ee"
                  fillOpacity="0.3"
                />
                <line
                  x1="24"
                  y1="24"
                  x2="24"
                  y2="4"
                  stroke="#22d3ee"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
              <circle cx="24" cy="24" r="2.5" fill="#22d3ee" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Running ConvLSTM inference on 512×512 radar sequence…
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Forward pass, categorical scoring (CSI/POD/FAR/BIAS), and 18 PNG
              frame renders run on CPU and can take several seconds.
            </p>
          </div>
        </div>
      )}

      {state.status === "error" && (
        <div
          className="mt-5 rounded-xl border border-red-300 bg-red-50 p-5 dark:border-red-800 dark:bg-red-950/50"
          role="alert"
        >
          <p className="font-semibold text-red-900 dark:text-red-200">
            {state.message}
          </p>
          <button
            type="button"
            onClick={runForecast}
            className="mt-3 rounded-lg border border-red-700 bg-white px-3.5 py-1.5 text-sm font-semibold text-red-800 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:border-red-500 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900/60"
          >
            Retry
          </button>
        </div>
      )}

      {state.status === "success" && (
        <ForecastResult
          forecast={state.forecast}
          leadIndex={leadIndex}
          onLeadIndexChange={setLeadIndex}
        />
      )}
    </section>
  );
}

function ForecastResult({
  forecast,
  leadIndex,
  onLeadIndexChange,
}: {
  forecast: ForecastResponse;
  leadIndex: number;
  onLeadIndexChange: (index: number) => void;
}) {
  const lead = forecast.leadMinutes[leadIndex];
  const panels = [
    {
      title: "Observed (Ground Truth)",
      shortName: "Observed",
      frame: forecast.frames.observed[leadIndex],
      dotClass: "bg-emerald-500",
    },
    {
      title: `ConvLSTM (${forecast.modelVersion})`,
      shortName: "ConvLSTM",
      frame: forecast.frames.convlstm[leadIndex],
      dotClass: "bg-sky-500 dark:bg-cyan-400",
    },
    {
      title: "Persistence Baseline",
      shortName: "Persistence",
      frame: forecast.frames.persistence[leadIndex],
      dotClass: "bg-amber-500",
    },
  ] as const;

  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="lead-time"
            className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            <span>Lead time:</span>
            <span className="rounded-md bg-sky-100 px-2 py-0.5 font-mono text-sm font-bold text-sky-900 tabular-nums dark:bg-cyan-950 dark:text-cyan-300">
              +{lead} min
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {forecast.leadMinutes.map((minutes, index) => {
              const active = index === leadIndex;
              return (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => onLeadIndexChange(index)}
                  aria-pressed={active}
                  className={
                    active
                      ? "rounded-md bg-sky-700 px-2.5 py-1 font-mono text-xs font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-cyan-500 dark:text-slate-950"
                      : "rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }
                >
                  +{minutes}m
                </button>
              );
            })}
          </div>
        </div>

        <input
          id="lead-time"
          type="range"
          min={10}
          max={60}
          step={10}
          value={lead}
          onChange={(event) =>
            onLeadIndexChange(Number(event.target.value) / 10 - 1)
          }
          aria-valuetext={`+${lead} minutes`}
          className="mt-4 w-full cursor-pointer accent-sky-700 dark:accent-cyan-400"
        />
        <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
          {forecast.leadMinutes.map((minutes) => (
            <span key={minutes}>+{minutes}m</span>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {panels.map(({ title, shortName, frame, dotClass }) => (
          <figure
            key={shortName}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <figcaption className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100">
              <span className="flex items-center gap-2 truncate">
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${dotClass}`}
                />
                <span className="truncate">{title}</span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
                +{lead}m
              </span>
            </figcaption>
            <div className="bg-slate-950 p-2">
              <img
                src={`data:image/png;base64,${frame}`}
                alt={`${shortName} radar frame at +${lead} minutes`}
                className="aspect-square w-full rounded object-contain"
              />
            </div>
          </figure>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Radar Reflectivity Scale (dBZ)
          </h3>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200">
            Heavy-rain gate: ≥34.0 dBZ ({forecast.thresholdMmPerHour} mm/h)
          </span>
        </div>

        <div className="relative mt-3">
          <div
            className="h-4 w-full rounded-md ring-1 ring-slate-300/80 dark:ring-slate-700"
            style={{
              background: `linear-gradient(to right, ${COLOR_STOPS.map(
                ({ dbz, color }) => `${color} ${((dbz + 10) / 70) * 100}%`,
              ).join(", ")})`,
            }}
            aria-label="Radar reflectivity colour scale from minus 10 to 60 dBZ"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 bottom-0 w-0.5 bg-slate-950 ring-1 ring-white dark:bg-white dark:ring-slate-950"
            style={{ left: `${HEAVY_RAIN_DBZ_PERCENT}%` }}
          />
        </div>

        <div className="mt-2 flex justify-between font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-400">
          {COLOR_STOPS.map(({ label }) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <MetricsTable forecast={forecast} leadIndex={leadIndex} />
        </div>
        <div className="lg:col-span-7">
          <CsiChart forecast={forecast} leadIndex={leadIndex} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <span>
          Run ID:{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800 dark:bg-slate-800 dark:text-slate-200">
            {forecast.runId}
          </code>
        </span>
        <span className="font-mono tabular-nums">
          Model: {forecast.modelVersion} · Inference latency:{" "}
          <strong className="text-slate-900 dark:text-slate-100">
            {forecast.latencyMs} ms
          </strong>
        </span>
      </div>
    </div>
  );
}

function MetricsTable({
  forecast,
  leadIndex,
}: {
  forecast: ForecastResponse;
  leadIndex: number;
}) {
  const rows: ReadonlyArray<{
    key: MetricKey;
    label: string;
    hint: string;
    convlstm: number | null;
    persistence: number | null;
  }> = [
    {
      key: "csi",
      label: "CSI",
      hint: "Higher better",
      convlstm: forecast.metrics.convlstm.csi[leadIndex],
      persistence: forecast.metrics.persistence.csi[leadIndex],
    },
    {
      key: "pod",
      label: "POD",
      hint: "Higher better",
      convlstm: forecast.metrics.convlstm.pod[leadIndex],
      persistence: forecast.metrics.persistence.pod[leadIndex],
    },
    {
      key: "far",
      label: "FAR",
      hint: "Lower better",
      convlstm: forecast.metrics.convlstm.far[leadIndex],
      persistence: forecast.metrics.persistence.far[leadIndex],
    },
    {
      key: "bias",
      label: "BIAS",
      hint: "1.000 ideal",
      convlstm: forecast.metrics.convlstm.bias[leadIndex],
      persistence: forecast.metrics.persistence.bias[leadIndex],
    },
  ];

  return (
    <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 bg-slate-100 px-4 py-3 dark:border-slate-800 dark:bg-slate-800">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Metrics at +{forecast.leadMinutes[leadIndex]} minutes
        </h3>
        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
          Threshold R ≥ {forecast.thresholdMmPerHour} mm/h · Δ = ConvLSTM −
          Persistence
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <caption className="sr-only">
            Verification metrics at +{forecast.leadMinutes[leadIndex]} minutes
          </caption>
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300">
            <tr>
              <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-3.5">
                Metric
              </th>
              <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-3.5">
                ConvLSTM
              </th>
              <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-3.5">
                Persist.
              </th>
              <th
                scope="col"
                className="px-2.5 py-2.5 text-right font-semibold sm:px-3.5"
              >
                Δ
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map(({ key, label, hint, convlstm, persistence }) => {
              const comparison = compareMetricModels(key, convlstm, persistence);
              return (
                <tr key={key}>
                  <th
                    scope="row"
                    className="px-2.5 py-2.5 font-semibold text-slate-900 sm:px-3.5 dark:text-slate-100"
                  >
                    <div>{label}</div>
                    <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                      {hint}
                    </div>
                  </th>
                  <td className="px-2.5 py-2.5 font-mono font-semibold text-sky-800 tabular-nums sm:px-3.5 dark:text-cyan-300">
                    {metricValue(convlstm)}
                  </td>
                  <td className="px-2.5 py-2.5 font-mono text-amber-800 tabular-nums sm:px-3.5 dark:text-amber-300">
                    {metricValue(persistence)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono tabular-nums sm:px-3.5">
                    {comparison.delta === null ? (
                      <span className="text-slate-400">—</span>
                    ) : (
                      <span
                        className={
                          comparison.winner === "convlstm"
                            ? "inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-300"
                            : "inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }
                      >
                        {comparison.deltaLabel}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function metricValue(value: number | null) {
  if (value === null) {
    return (
      <span
        className="text-slate-400"
        title="no heavy rain in this frame or no forecast heavy rain (undefined)"
      >
        —
      </span>
    );
  }
  return formatMetric(value);
}

function CsiChart({
  forecast,
  leadIndex,
}: {
  forecast: ForecastResponse;
  leadIndex: number;
}) {
  const convlstmPoints = buildChartPoints(
    forecast.metrics.convlstm.csi,
    CHART_WIDTH,
    CHART_HEIGHT,
  );
  const persistencePoints = buildChartPoints(
    forecast.metrics.persistence.csi,
    CHART_WIDTH,
    CHART_HEIGHT,
  );
  const convlstmPath = buildChartPath(convlstmPoints);
  const persistencePath = buildChartPath(persistencePoints);
  const activeX = convlstmPoints[leadIndex]?.x ?? 36;
  const activeLead = forecast.leadMinutes[leadIndex];

  return (
    <section
      className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
      aria-labelledby="csi-chart-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-4 py-3 dark:border-slate-800 dark:bg-slate-800">
        <div>
          <h3
            id="csi-chart-heading"
            className="text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            CSI vs Lead Time
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
            Active marker synced to +{activeLead} min
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0.5 w-3.5 rounded bg-sky-600 dark:bg-cyan-400"
            />
            ConvLSTM
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0.5 w-3.5 rounded bg-amber-600 dark:bg-amber-400"
            />
            Persistence
          </span>
        </div>
      </div>

      <div className="p-4">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="h-auto w-full text-slate-600 dark:text-slate-300"
          role="img"
          aria-labelledby="csi-chart-title csi-chart-description"
        >
          <title id="csi-chart-title">CSI by lead time for both models</title>
          <desc id="csi-chart-description">
            Lines show Critical Success Index from zero to one across the six
            forecast lead times from +10 to +60 minutes for ConvLSTM and
            Persistence.
          </desc>

          {GRID_TICKS.map((tick) => {
            const y = 36 + (1 - tick) * (CHART_HEIGHT - 72);
            return (
              <g key={tick}>
                <line
                  x1="36"
                  y1={y}
                  x2={CHART_WIDTH - 36}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity={tick === 0 ? 0.35 : 0.14}
                  strokeDasharray={tick === 0 ? undefined : "4 4"}
                />
                <text
                  x="30"
                  y={y + 4}
                  textAnchor="end"
                  className="fill-current font-mono text-[10px]"
                >
                  {tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          <line
            x1="36"
            y1="36"
            x2="36"
            y2={CHART_HEIGHT - 36}
            stroke="currentColor"
            strokeOpacity="0.35"
          />

          <line
            x1={activeX}
            y1="30"
            x2={activeX}
            y2={CHART_HEIGHT - 36}
            stroke="#0ea5e9"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          <path
            d={persistencePath}
            fill="none"
            stroke="#d97706"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={convlstmPath}
            fill="none"
            stroke="#0284c7"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {persistencePoints.map((point, index) =>
            point.y === null ? null : (
              <circle
                key={`persist-${forecast.leadMinutes[index]}`}
                cx={point.x}
                cy={point.y}
                r={index === leadIndex ? 5.5 : 3.5}
                fill="#d97706"
                stroke="#ffffff"
                strokeWidth={index === leadIndex ? 2 : 1.5}
              />
            ),
          )}

          {convlstmPoints.map((point, index) =>
            point.y === null ? null : (
              <circle
                key={`convlstm-${forecast.leadMinutes[index]}`}
                cx={point.x}
                cy={point.y}
                r={index === leadIndex ? 6 : 4}
                fill="#0284c7"
                stroke="#ffffff"
                strokeWidth={index === leadIndex ? 2 : 1.5}
              />
            ),
          )}

          {forecast.leadMinutes.map((minutes, index) => (
            <text
              key={minutes}
              x={convlstmPoints[index].x}
              y="224"
              textAnchor="middle"
              className={
                index === leadIndex
                  ? "fill-sky-700 font-mono text-[11px] font-bold dark:fill-cyan-400"
                  : "fill-current font-mono text-[11px]"
              }
            >
              +{minutes}m
            </text>
          ))}
        </svg>
      </div>
    </section>
  );
}
