import type { FlightSearchParams, FlightOffer } from './types';
import { allDatesInRange, deduplicateFlights, clampDateToFuture } from './utils';
import { generateMockFlights } from './mockFlights';

/**
 * Searches flights for the exact date range given — no ±3 expansion.
 * Callers are responsible for deciding whether to expand the window.
 * Returns flights sorted price low-to-high.
 */
export async function searchFlights(params: FlightSearchParams): Promise<FlightOffer[]> {
  const depStart = clampDateToFuture(params.departureDateStart!);
  const depEnd = params.departureDateEnd ?? depStart;

  const dates = allDatesInRange(depStart, depEnd);
  const allFlights = dates.flatMap((date) => generateMockFlights(params, date));

  return deduplicateFlights(allFlights).sort(
    (a, b) => parseFloat(a.price) - parseFloat(b.price)
  );
}
