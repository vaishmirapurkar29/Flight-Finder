import { NextRequest, NextResponse } from 'next/server';
import { extractFlightParams, generateSummary } from '@/lib/claude';
import { searchFlights } from '@/lib/amadeus';
import { shiftDate, clampDateToFuture } from '@/lib/utils';
import type { SearchResponse, FlightSearchParams } from '@/lib/types';

const cache = new Map<string, SearchResponse>();
const CACHE_MAX = 50;

function addToCache(key: string, value: SearchResponse): void {
  if (cache.size >= CACHE_MAX) {
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) cache.delete(firstKey);
  }
  cache.set(key, value);
}

export async function POST(request: NextRequest) {
  let body: { query?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const { query } = body;
  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return NextResponse.json({ error: 'Query is required.' }, { status: 400 });
  }

  const cacheKey = query.trim().toLowerCase();
  if (cache.has(cacheKey)) {
    return NextResponse.json(cache.get(cacheKey));
  }

  const extracted = await extractFlightParams(query);
  if ('missingInfo' in extracted) {
    return NextResponse.json({ error: extracted.missingInfo }, { status: 422 });
  }

  const params = extracted as FlightSearchParams;
  if (!params.originLocationCode || !params.destinationLocationCode || !params.departureDateStart) {
    return NextResponse.json(
      { error: 'Please include your origin, destination, and travel dates.' },
      { status: 422 }
    );
  }

  const depStart = params.departureDateStart;
  const depEnd = params.departureDateEnd ?? depStart;
  const isExactDate = depStart === depEnd;

  // For exact date, expand ±3 so client can surface cheaper nearby-date options.
  // For a range, search only the stated window.
  const searchParams: FlightSearchParams = isExactDate
    ? { ...params, departureDateStart: clampDateToFuture(shiftDate(depStart, -3)), departureDateEnd: shiftDate(depEnd, 3) }
    : params;

  let flightResults;
  try {
    flightResults = await searchFlights(searchParams);
  } catch (err) {
    console.error('Flight search failed:', err);
    return NextResponse.json({ error: 'Flight search failed. Please try again.' }, { status: 500 });
  }

  const summary = generateSummary(params, flightResults, isExactDate);

  const response: SearchResponse = {
    summary,
    flightResults,
    searchParams: params,
    maxPrice: params.maxPrice ?? null,
  };

  addToCache(cacheKey, response);
  return NextResponse.json(response);
}
