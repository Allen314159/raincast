export type MetricValue = number | null;

export type MetricKey = "csi" | "pod" | "far" | "bias";

export interface ChartPoint {
  x: number;
  y: number | null;
  value: MetricValue;
}

export interface MetricComparison {
  delta: number | null;
  deltaLabel: string;
  winner: "convlstm" | "persistence" | "tie" | null;
}

const TIE_EPSILON = 1e-6;

export function formatMetric(value: MetricValue): string {
  return value === null ? "—" : value.toFixed(3);
}

/**
 * Compare ConvLSTM against Persistence for a single categorical verification metric.
 * Higher CSI/POD is better; lower FAR is better; BIAS closer to 1.0 is better.
 */
export function compareMetricModels(
  metric: MetricKey,
  convlstm: MetricValue,
  persistence: MetricValue,
): MetricComparison {
  if (
    convlstm === null ||
    persistence === null ||
    !Number.isFinite(convlstm) ||
    !Number.isFinite(persistence)
  ) {
    return { delta: null, deltaLabel: "—", winner: null };
  }

  const delta = convlstm - persistence;
  const formattedAbs = Math.abs(delta).toFixed(3);
  const deltaLabel =
    Math.abs(delta) < 0.0005
      ? "0.000"
      : `${delta > 0 ? "+" : "−"}${formattedAbs}`;

  let scoreDiff: number;
  if (metric === "csi" || metric === "pod") {
    scoreDiff = convlstm - persistence;
  } else if (metric === "far") {
    scoreDiff = persistence - convlstm;
  } else {
    // BIAS = 1.0 is unbiased; compare distance from 1.0.
    scoreDiff = Math.abs(persistence - 1) - Math.abs(convlstm - 1);
  }

  const winner =
    Math.abs(scoreDiff) <= TIE_EPSILON
      ? "tie"
      : scoreDiff > 0
        ? "convlstm"
        : "persistence";

  return { delta, deltaLabel, winner };
}

export function buildChartPoints(
  values: readonly MetricValue[],
  width = 600,
  height = 240,
): ChartPoint[] {
  const padding = 36;
  const usableWidth = Math.max(width - padding * 2, 1);
  const usableHeight = Math.max(height - padding * 2, 1);
  const step = values.length > 1 ? usableWidth / (values.length - 1) : 0;

  return values.map((value, index) => ({
    x: padding + step * index,
    y:
      value === null
        ? null
        : padding + (1 - Math.min(Math.max(value, 0), 1)) * usableHeight,
    value,
  }));
}

export function buildChartPath(points: readonly ChartPoint[]): string {
  let path = "";
  let segmentOpen = false;

  for (const point of points) {
    if (point.y === null) {
      segmentOpen = false;
      continue;
    }

    path += `${segmentOpen ? "L" : "M"} ${point.x} ${point.y} `;
    segmentOpen = true;
  }

  return path.trim();
}

export function forecastErrorMessage(status: number): string {
  switch (status) {
    case 404:
      return "This event could not be found.";
    case 502:
      return "The inference service returned an invalid response.";
    case 503:
      return "The inference service is unavailable.";
    case 504:
      return "The inference service timed out.";
    default:
      return "The forecast could not be generated. Please try again.";
  }
}
