const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const UTC_PLUS_7_MS = 7 * 60 * 60 * 1000;

function formatUtcComponents(date: Date, suffix: string): string {
  const day = date.getUTCDate();
  const month = MONTHS[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");

  return `${day} ${month} ${year}, ${hours}:${minutes} ${suffix}`;
}

/**
 * Format a date for display on event cards in UTC.
 * Returns a human-readable UTC date string, or a fallback if the date is null.
 */
export function formatEventDate(date: Date | null): string {
  if (date === null) {
    return "time not verified";
  }

  return formatUtcComponents(date, "UTC");
}

/**
 * Format a date in Ho Chi Minh City local time (UTC+7) without relying on host timezone.
 */
export function formatEventLocalDate(date: Date | null): string {
  if (date === null) {
    return "time not verified";
  }

  const shifted = new Date(date.getTime() + UTC_PLUS_7_MS);
  return formatUtcComponents(shifted, "UTC+7");
}
