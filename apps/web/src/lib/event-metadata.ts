export interface ParsedEventMetadata {
  radarProduct: string | null;
  archiveStartIndex: number | null;
  timeBasis: string | null;
  isRawVerified: boolean;
  heavyRainFraction: number | null;
}

const EMPTY_METADATA: ParsedEventMetadata = {
  radarProduct: null,
  archiveStartIndex: null,
  timeBasis: null,
  isRawVerified: false,
  heavyRainFraction: null,
};

/**
 * Parse factual fields from the manifest-generated event description.
 * Returns null for any field not present so callers never invent metadata.
 */
export function parseEventDescription(
  description: string | null,
): ParsedEventMetadata {
  if (!description || description.trim() === "") {
    return EMPTY_METADATA;
  }

  const productMatch = /Radar product\s+([^;]+)/i.exec(description);
  const indexMatch = /archive start index\s+(\d+)/i.exec(description);
  const basisMatch = /time basis\s+([^;.]+)/i.exec(description);
  const fractionMatch = /measured heavy-rain fraction\s+([0-9]+(?:\.[0-9]+)?)/i.exec(
    description,
  );

  const archiveStartIndex = indexMatch ? Number.parseInt(indexMatch[1], 10) : null;
  const rawFraction = fractionMatch ? Number.parseFloat(fractionMatch[1]) : null;
  const heavyRainFraction =
    rawFraction !== null &&
    Number.isFinite(rawFraction) &&
    rawFraction >= 0 &&
    rawFraction <= 1
      ? rawFraction
      : null;

  const timeBasis = basisMatch ? basisMatch[1].trim() : null;

  return {
    radarProduct: productMatch ? productMatch[1].trim().replace(/\.$/, "") : null,
    archiveStartIndex:
      archiveStartIndex !== null && Number.isSafeInteger(archiveStartIndex)
        ? archiveStartIndex
        : null,
    timeBasis,
    isRawVerified: timeBasis?.toLowerCase() === "raw-verified",
    heavyRainFraction,
  };
}

/**
 * Format a measured heavy-rain pixel fraction (in [0, 1]) as a percentage label.
 */
export function formatHeavyRainPercent(fraction: number | null): string {
  if (fraction === null || !Number.isFinite(fraction) || fraction < 0) {
    return "—";
  }

  const percent = fraction * 100;
  if (percent === 0) {
    return "0.00%";
  }
  if (percent < 0.1) {
    return `${percent.toFixed(3)}%`;
  }
  return `${percent.toFixed(2)}%`;
}

/**
 * Compute a proportional bar width in [0, 100] relative to the catalog's max heavy-rain fraction.
 */
export function heavyRainBarWidthPercent(
  fraction: number | null,
  maxFraction: number,
): number {
  if (
    fraction === null ||
    !Number.isFinite(fraction) ||
    fraction <= 0 ||
    !Number.isFinite(maxFraction) ||
    maxFraction <= 0
  ) {
    return 0;
  }

  const ratio = (fraction / maxFraction) * 100;
  return Math.min(100, Math.max(4, Math.round(ratio)));
}
