import { NextRequest, NextResponse } from 'next/server';
import { searchFlights } from '@/lib/amadeus';
import { generateSummary } from '@/lib/claude';
import { shiftDate, clampDateToFuture } from '@/lib/utils';
import type { FlightSearchParams, FlightOffer, SearchResponse } from '@/lib/types';

const cache = new Map<string, SearchResponse>();
const CACHE_MAX = 50;

function getCacheKey(params: FlightSearchParams): string {
  return JSON.stringify({
    o: params.originLocationCode,
    d: params.destinationLocationCode,
    s: params.departureDateStart,
    e: params.departureDateEnd,
    c: params.travelClass,
    n: params.nonStop,
    p: params.maxPrice,
  });
}

function addToCache(key: string, value: SearchResponse): void {
  if (cache.size >= CACHE_MAX) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(key, value);
}

export async function POST(request: NextRequest) {
  let body: { selectedOutbound: FlightOffer; searchParams: FlightSearchParams };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const { selectedOutbound, searchParams } = body;

  if (!selectedOutbound || !searchParams) {
    return NextResponse.json({ error: 'Missing selectedOutbound or searchParams.' }, { status: 400 });
  }

  if (!searchParams.returnDateStart) {
    return NextResponse.json({ error: 'No return date specified.' }, { status: 400 });
  }

  const retStart = searchParams.returnDateStart;
  const retEnd = searchParams.returnDateEnd ?? retStart;
  const isExactDate = retStart === retEnd;

  // Base return params: swap origin/destination, use return date as departure
  const baseReturnParams: FlightSearchParams = {
    ...searchParams,
    originLocationCode: searchParams.destinationLocationCode,
    destinationLocationCode: searchParams.originLocationCode,
    departureDateStart: retStart,
    departureDateEnd: retEnd,
    returnDateStart: null,
    returnDateEnd: null,
  };

  const searchReturnParams: FlightSearchParams = isExactDate
    ? { ...baseReturnParams, departureDateStart: clampDateToFuture(shiftDate(retStart, -3)), departureDateEnd: shiftDate(retEnd, 3) }
    : baseReturnParams;

  const cacheKey = getCacheKey(searchReturnParams);
  if (cache.has(cacheKey)) {
    return NextResponse.json(cache.get(cacheKey));
  }

  let flightResults;
  try {
    flightResults = await searchFlights(searchReturnParams);
  } catch (err) {
    console.error('Return flight search failed:', err);
    return NextResponse.json({ error: 'Return flight search failed. Please try again.' }, { status: 500 });
  }

  const summary = generateSummary(baseReturnParams, flightResults, isExactDate, true);

  const response: SearchResponse = {
    summary,
    flightResults,
    searchParams: baseReturnParams,
    maxPrice: searchParams.maxPrice ?? null,
  };

  addToCache(cacheKey, response);
  return NextResponse.json(response);
}
