'use client';

import type { FlightOffer } from '@/lib/types';
import { formatTime, formatDate, formatDuration } from '@/lib/utils';

interface Props {
  outbound: FlightOffer;
  returnFlight: FlightOffer;
}

function LegRow({ label, flight }: { label: string; flight: FlightOffer }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 w-16 flex-shrink-0">{label}</span>
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span className="text-sm font-bold text-gray-900">{flight.origin} → {flight.destination}</span>
        <span className="text-xs text-gray-500">{formatDate(flight.departureTime)}</span>
        <span className="text-xs text-gray-500">{formatTime(flight.departureTime)} – {formatTime(flight.arrivalTime)}</span>
        <span className="text-xs text-gray-400">({formatDuration(flight.duration)})</span>
      </div>
      <span className="text-sm font-semibold text-gray-700 flex-shrink-0">
        ${parseFloat(flight.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}
      </span>
    </div>
  );
}

export default function TripSummary({ outbound, returnFlight }: Props) {
  const total = parseFloat(outbound.price) + parseFloat(returnFlight.price);

  return (
    <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
      <p className="text-sm font-semibold text-indigo-900 mb-3">Your trip</p>
      <div className="flex flex-col gap-2">
        <LegRow label="Outbound" flight={outbound} />
        <div className="border-t border-indigo-200 my-1" />
        <LegRow label="Return" flight={returnFlight} />
      </div>
      <div className="mt-3 flex justify-end">
        <div className="text-right">
          <p className="text-xs text-gray-500">Total (per person)</p>
          <p className="text-xl font-bold text-indigo-700">
            ${total.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>
    </div>
  );
}
