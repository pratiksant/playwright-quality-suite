/** Dates are computed in UTC so tests behave the same on every machine and CI runner. */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function daysFromToday(days: number): string {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoDate(date);
}
