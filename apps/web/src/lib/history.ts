export interface HistoryRunMetricsInput {
  modelVersion: string;
  latencyMs: number;
  csiConvlstm: unknown;
  csiPersist: unknown;
}

export interface HistorySummary {
  totalRuns: number;
  latestModelVersion: string | null;
  medianCsiConvlstm30: number | null;
  bestCsiConvlstm30: number | null;
  medianLatencyMs: number | null;
}

export function formatHistoryDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}

export function getCsiAt30(value: unknown): number | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const csi = value[2];
  return typeof csi === "number" && Number.isFinite(csi) ? csi : null;
}

function computeMedian(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[middle];
  }
  return (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Summarize a slice of saved forecast runs without inventing values when metrics are null.
 */
export function summarizeHistoryRuns(
  runs: readonly HistoryRunMetricsInput[],
): HistorySummary {
  const csi30Values: number[] = [];
  const latencies: number[] = [];

  for (const run of runs) {
    const csi = getCsiAt30(run.csiConvlstm);
    if (csi !== null) {
      csi30Values.push(csi);
    }
    if (typeof run.latencyMs === "number" && Number.isFinite(run.latencyMs)) {
      latencies.push(run.latencyMs);
    }
  }

  const medianLatency = computeMedian(latencies);

  return {
    totalRuns: runs.length,
    latestModelVersion: runs[0]?.modelVersion ?? null,
    medianCsiConvlstm30: computeMedian(csi30Values),
    bestCsiConvlstm30: csi30Values.length > 0 ? Math.max(...csi30Values) : null,
    medianLatencyMs: medianLatency !== null ? Math.round(medianLatency) : null,
  };
}
