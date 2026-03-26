import type { FlightOffer, FlightSearchParams } from './types';

const AIRLINES = ['AA', 'BA', 'DL', 'UA', 'LH', 'AF', 'EK', 'QR', 'VS', 'AC'];

const CABIN_MULTIPLIERS: Record<string, number> = {
  ECONOMY: 1,
  PREMIUM_ECONOMY: 1.8,
  BUSINESS: 3.5,
  FIRST: 6.0,
};

const ALL_CABINS = ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST'];

// Templates: [departureTime, durationISO, stops]
const FLIGHT_TEMPLATES: [string, string, number][] = [
  ['06:15', 'PT7H45M', 0],
  ['08:30', 'PT9H10M', 1],
  ['10:00', 'PT8H30M', 0],
  ['12:45', 'PT11H20M', 2],
  ['14:30', 'PT8H0M',  0],
  ['16:00', 'PT10H30M', 1],
  ['18:45', 'PT9H0M',  0],
  ['21:00', 'PT12H0M', 1],
  ['23:15', 'PT8H45M', 0],
  ['07:00', 'PT13H30M', 2],
];

// Cheap days: Mon(1)/Tue(2). Expensive: Fri(5)/Sat(6).
const DAY_MULTIPLIERS = [1.08, 0.88, 0.85, 0.95, 1.0, 1.18, 1.22];

// Stable pseudo-random from a string seed
function seededRand(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function parseDurationToMinutes(iso: string): number {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!m) return 0;
  return parseInt(m[1] || '0') * 60 + parseInt(m[2] || '0');
}

function addMinutesToDatetime(isoDate: string, timeStr: string, minutes: number): string {
  const [h, min] = timeStr.split(':').map(Number);
  const total = h * 60 + min + minutes;
  const arrH = Math.floor(total / 60) % 24;
  const arrMin = total % 60;
  const dayOffset = total >= 1440 ? 1 : 0;
  const base = new Date(isoDate + 'T00:00:00');
  base.setDate(base.getDate() + dayOffset);
  const arrDate = base.toISOString().split('T')[0];
  return `${arrDate}T${String(arrH).padStart(2, '0')}:${String(arrMin).padStart(2, '0')}:00`;
}

/**
 * Generates mock flights for a given date across ALL 4 cabin classes.
 * Returns up to 40 flights (10 templates × 4 cabins), minus any excluded by nonStop filter.
 */
export function generateMockFlights(
  params: FlightSearchParams,
  departureDate: string,
): FlightOffer[] {
  const origin = params.originLocationCode!;
  const dest = params.destinationLocationCode!;
  const basePrice = 420;
  const dayOfWeek = new Date(departureDate + 'T00:00:00').getDay();
  const dayMult = DAY_MULTIPLIERS[dayOfWeek];

  const flights: FlightOffer[] = [];

  FLIGHT_TEMPLATES.forEach(([depTime, duration, stops], i) => {
    if (params.nonStop === true && stops > 0) return;
    if (params.nonStop === false && stops === 0) return;

    const airline = AIRLINES[i % AIRLINES.length];
    const arrivalTime = addMinutesToDatetime(departureDate, depTime, parseDurationToMinutes(duration));

    ALL_CABINS.forEach((cabin) => {
      const cabinMult = CABIN_MULTIPLIERS[cabin] ?? 1;
      const seed = `${origin}-${dest}-${departureDate}-${i}-${cabin}`;
      const variation = 0.78 + seededRand(seed) * 0.48; // ±24% randomness
      const price = Math.round(basePrice * cabinMult * dayMult * variation);

      flights.push({
        id: `mock-${seed}`,
        airline,
        origin,
        destination: dest,
        departureTime: `${departureDate}T${depTime}:00`,
        arrivalTime,
        duration,
        stops,
        price: String(price),
        currency: 'USD',
        cabin,
      });
    });
  });

  return flights;
}
