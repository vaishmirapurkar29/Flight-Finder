import type { FlightOffer } from './types';

export function parseDurationMinutes(isoDuration: string): number {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  return hours * 60 + minutes;
}

export function formatDuration(isoDuration: string): string {
  const totalMinutes = parseDurationMinutes(isoDuration);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

// Amadeus returns local airport time without timezone: "2026-04-22T14:30:00"
export function formatTime(isoDateTime: string): string {
  const timePart = isoDateTime.split('T')[1];
  if (!timePart) return '';
  return timePart.substring(0, 5); // HH:MM
}

export function formatDate(isoDateTime: string): string {
  const datePart = isoDateTime.split('T')[0];
  const [year, month, day] = datePart.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function isNextDay(departureTime: string, arrivalTime: string): boolean {
  return arrivalTime.split('T')[0] > departureTime.split('T')[0];
}

export function shiftDate(isoDate: string, days: number): string {
  const d = new Date(isoDate + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function clampDateToFuture(isoDate: string): string {
  const today = new Date().toISOString().split('T')[0];
  return isoDate < today ? today : isoDate;
}

export function dateDiffDays(startDate: string, endDate: string): number {
  const a = new Date(startDate + 'T00:00:00');
  const b = new Date(endDate + 'T00:00:00');
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

// Returns every date in the range, inclusive
export function allDatesInRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const current = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

export function sampleDatesFromRange(
  startDate: string,
  endDate: string | null,
  count: number
): string[] {
  if (!endDate || startDate === endDate) return [startDate];

  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return [startDate];
  if (diffDays === 1) return [startDate, endDate];

  const sampleCount = Math.min(count, diffDays + 1);
  const dates: string[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const dayOffset = Math.round((i * diffDays) / (sampleCount - 1));
    const d = new Date(start.getTime() + dayOffset * 24 * 60 * 60 * 1000);
    dates.push(d.toISOString().split('T')[0]);
  }
  return [...new Set(dates)];
}

export function deduplicateFlights(flights: FlightOffer[]): FlightOffer[] {
  const seen = new Set<string>();
  return flights.filter((f) => {
    const key = `${f.airline}-${f.departureTime}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}


// Returns the hour (0–23) from an Amadeus departure time string
export function departureHour(isoDateTime: string): number {
  const timePart = isoDateTime.split('T')[1];
  if (!timePart) return 0;
  return parseInt(timePart.substring(0, 2), 10);
}

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: 'Morning (6 am–12 pm)',
  afternoon: 'Afternoon (12–6 pm)',
  evening: 'Evening (6–12 pm)',
  night: 'Night (12–6 am)',
};

export function getTimeOfDay(isoDateTime: string): TimeOfDay {
  const hour = departureHour(isoDateTime);
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  if (hour >= 18) return 'evening';
  return 'night';
}
