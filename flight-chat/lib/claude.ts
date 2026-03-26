import Anthropic from '@anthropic-ai/sdk';
import type { FlightSearchParams, FlightOffer, MissingInfoResponse } from './types';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function todayDate(): string {
  return new Date().toISOString().split('T')[0];
}

const EXTRACTION_SYSTEM = `Today's date is ${todayDate()}.

You extract flight search parameters from a user query. Output JSON only. No explanation, no markdown fences.

Required fields the user MUST provide: origin, destination, travel dates.
Budget/price range is OPTIONAL — if not mentioned, set maxPrice to null.

Round-trip detection: if the user uses words like "trip", "vacation", "visit", "holiday", "getaway", or "travel to and back", treat it as a round trip. A round trip requires BOTH a departure date AND a return date. If the return date is missing for a round trip, include "return date" in the missing fields.

If any required field is missing, return exactly:
{"missingInfo": "Please include [list the missing fields]. Example: New York to Paris, mid-June, non-stop."}

If all required fields are present, return:
{
  "originLocationCode": "SEA",
  "destinationLocationCode": "LHR",
  "departureDateStart": "2026-04-22",
  "departureDateEnd": "2026-04-30",
  "returnDateStart": null,
  "returnDateEnd": null,
  "tripDurationDays": null,
  "adults": 1,
  "travelClass": "ECONOMY",
  "maxPrice": 800,
  "nonStop": true,
  "currencyCode": "USD",
  "max": 10
}

Rules:
- Use 3-letter IATA airport codes. Map city names: London→LHR, Paris→CDG, New York→JFK, Tokyo→NRT, Dubai→DXB, Chicago→ORD, LA→LAX, SF→SFO, Seattle→SEA, Miami→MIA, Boston→BOS, Atlanta→ATL, Dallas→DFW, Sydney→SYD, Singapore→SIN, Bangkok→BKK.
- "late April" = April 22–30. "early May" = May 1–10. "mid June" = June 11–20. "next month" = calculate from today.
- Single departure date: set departureDateEnd = departureDateStart.
- returnDateStart / returnDateEnd: set both for round trips. Use the same date for both if a fixed return date is given. Use a range if vague (e.g. "return late April" → returnDateStart="2026-04-22", returnDateEnd="2026-04-30"). Set both to null for one-way.
- Trip duration: if the user mentions a trip length (e.g. "5 days", "a week", "10-day trip"), set tripDurationDays to that number (7 for "a week", 14 for "two weeks", etc.). Also compute returnDateStart by adding tripDurationDays to departureDateStart, and returnDateEnd by adding tripDurationDays to departureDateEnd. E.g. depart mid-April (Apr 11–20) for 5 days → tripDurationDays=5, returnDateStart="2026-04-16", returnDateEnd="2026-04-25". If no duration mentioned, set tripDurationDays to null.
- nonStop: true if "non-stop"/"direct", false if "with a stop"/"connecting", null if not mentioned.
- maxPrice: integer USD price cap if user mentions a budget, otherwise null.
- travelClass: ECONOMY unless user specifies business/first/premium.
- adults: 1 unless specified.
- currencyCode: always "USD".
- max: always 10.`;

export async function extractFlightParams(
  query: string
): Promise<FlightSearchParams | MissingInfoResponse> {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 500,
    system: EXTRACTION_SYSTEM,
    messages: [{ role: 'user', content: query }],
  });

  const raw = response.content[0].type === 'text' ? response.content[0].text.trim() : '';
  // Strip accidental markdown fences
  const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    return {
      missingInfo:
        'Could not understand your request. Please include your origin, destination, and travel dates.',
    };
  }
}

export function generateSummary(
  params: FlightSearchParams,
  results: FlightOffer[],
  isExactDate = false,
  isReturnLeg = false
): string {
  const origin = params.originLocationCode ?? '?';
  const dest = params.destinationLocationCode ?? '?';
  const depStart = params.departureDateStart ?? '';
  const depEnd = params.departureDateEnd ?? depStart;
  const dateLabel = depStart === depEnd ? depStart : `${depStart} – ${depEnd}`;

  const isRoundTrip = !!(params.returnDateStart || params.returnDateEnd);
  const legLabel = isReturnLeg ? 'Return' : isRoundTrip ? 'Outbound' : '';
  const prefix = legLabel ? `${legLabel} flights` : 'Flights';

  if (results.length === 0) {
    const hints: string[] = [];
    if (params.nonStop) hints.push('allow connections');
    if (params.maxPrice) hints.push('increase your budget');
    hints.push('try different dates');
    return `No ${legLabel || 'one-way'} flights found from ${origin} to ${dest} for ${dateLabel}. Try: ${hints.join(', ')}.`;
  }

  const cheapest = results[0];
  const fromPrice = `from $${parseFloat(cheapest.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  const searchNote = isExactDate ? `on ${dateLabel} (±3 days checked for cheaper options below)` : `for ${dateLabel}`;

  return `${prefix} from ${origin} to ${dest} ${searchNote} · ${fromPrice}`;
}
