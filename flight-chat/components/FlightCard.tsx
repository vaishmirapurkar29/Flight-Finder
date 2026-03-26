import type { FlightOffer } from '@/lib/types';
import { formatTime, formatDuration, formatDate, isNextDay } from '@/lib/utils';

interface Props {
  flight: FlightOffer;
  onSelect?: (flight: FlightOffer) => void;
  selected?: boolean;
}

const AIRLINE_NAMES: Record<string, string> = {
  AA: 'American Airlines',
  BA: 'British Airways',
  DL: 'Delta Air Lines',
  UA: 'United Airlines',
  LH: 'Lufthansa',
  AF: 'Air France',
  EK: 'Emirates',
  QR: 'Qatar Airways',
  SQ: 'Singapore Airlines',
  CX: 'Cathay Pacific',
  KL: 'KLM',
  IB: 'Iberia',
  TK: 'Turkish Airlines',
  NH: 'ANA',
  JL: 'Japan Airlines',
  VS: 'Virgin Atlantic',
  AC: 'Air Canada',
  QF: 'Qantas',
  EY: 'Etihad Airways',
  WN: 'Southwest Airlines',
};

function StopsBadge({ stops }: { stops: number }) {
  if (stops === 0) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
        Non-stop
      </span>
    );
  }
  if (stops === 1) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">
        1 stop
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
      {stops} stops
    </span>
  );
}

function CabinBadge({ cabin }: { cabin: string }) {
  const label =
    cabin === 'PREMIUM_ECONOMY'
      ? 'Premium Economy'
      : cabin.charAt(0) + cabin.slice(1).toLowerCase();
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700">
      {label}
    </span>
  );
}

export default function FlightCard({ flight, onSelect, selected }: Props) {
  const airlineName = AIRLINE_NAMES[flight.airline] ?? flight.airline;
  const nextDay = isNextDay(flight.departureTime, flight.arrivalTime);
  const depDate = formatDate(flight.departureTime);

  return (
    <div className={`bg-white rounded-xl border shadow-sm transition-shadow overflow-hidden ${selected ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200 hover:shadow-md'}`}>
      {/* Left accent bar */}
      <div className="flex">
        <div className="w-1 bg-indigo-500 flex-shrink-0 rounded-l-xl" />

        <div className="flex-1 p-4">
          {/* Top row: airline + date + price */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 text-sm font-bold">
                {flight.airline}
              </span>
              <div>
                <p className="text-sm font-semibold text-gray-900">{airlineName}</p>
                <p className="text-xs text-gray-400">{depDate}</p>
              </div>
            </div>

            <div className="text-right flex-shrink-0">
              <p className="text-2xl font-bold text-gray-900">
                {flight.currency === 'USD' ? '$' : flight.currency + ' '}
                {parseFloat(flight.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </p>
              <p className="text-xs text-gray-400">per person</p>
            </div>
          </div>

          {/* Route row */}
          <div className="mt-3 flex items-center gap-2">
            {/* Departure */}
            <div className="text-center min-w-[3.5rem]">
              <p className="text-xl font-bold text-gray-900">{formatTime(flight.departureTime)}</p>
              <p className="text-xs font-medium text-gray-500">{flight.origin}</p>
            </div>

            {/* Flight path */}
            <div className="flex-1 flex flex-col items-center gap-0.5">
              <p className="text-xs text-gray-400">{formatDuration(flight.duration)}</p>
              <div className="w-full flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-gray-400 flex-shrink-0" />
                <div className="flex-1 h-px bg-gray-300" />
                {flight.stops > 0 && (
                  <>
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400 flex-shrink-0" />
                    <div className="flex-1 h-px bg-gray-300" />
                  </>
                )}
                <div className="text-gray-500 text-xs flex-shrink-0">✈</div>
              </div>
            </div>

            {/* Arrival */}
            <div className="text-center min-w-[3.5rem]">
              <p className="text-xl font-bold text-gray-900">
                {formatTime(flight.arrivalTime)}
                {nextDay && <sup className="text-xs text-orange-500 ml-0.5">+1</sup>}
              </p>
              <p className="text-xs font-medium text-gray-500">{flight.destination}</p>
            </div>
          </div>

          {/* Badges + Select button */}
          <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <StopsBadge stops={flight.stops} />
              <CabinBadge cabin={flight.cabin} />
            </div>
            {onSelect && (
              <button
                onClick={() => onSelect(flight)}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  selected
                    ? 'bg-indigo-100 text-indigo-700 cursor-default'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
                disabled={selected}
              >
                {selected ? 'Selected ✓' : 'Select flight →'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
