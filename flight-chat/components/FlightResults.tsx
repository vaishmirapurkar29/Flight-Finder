'use client';

import { useState } from 'react';
import type { FlightOffer } from '@/lib/types';
import { type TimeOfDay, TIME_OF_DAY_LABELS, getTimeOfDay } from '@/lib/utils';
import FlightCard from './FlightCard';

interface Props {
  summary: string;
  flights: FlightOffer[];
  tip?: string;
  maxPrice?: number | null;
  defaultCabinFilter?: string | null;
  exactDepartureDate?: string | null;
  onSelect?: (flight: FlightOffer) => void;
  selectedFlightId?: string | null;
}

const TIME_FILTERS: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

const CABIN_LABELS: Record<string, string> = {
  ECONOMY: 'Economy',
  PREMIUM_ECONOMY: 'Premium Economy',
  BUSINESS: 'Business',
  FIRST: 'First',
};

const CABIN_ORDER = ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST'];

export default function FlightResults({
  summary, flights, tip, maxPrice, defaultCabinFilter,
  exactDepartureDate, onSelect, selectedFlightId,
}: Props) {
  const [timeFilter, setTimeFilter] = useState<TimeOfDay | null>(null);
  const [cabinFilter, setCabinFilter] = useState<string | null>(
    defaultCabinFilter ?? 'ECONOMY'
  );

  const availableTimeBuckets = new Set(flights.map((f) => getTimeOfDay(f.departureTime)));
  const availableCabins = new Set(flights.map((f) => f.cabin));
  const cabinsToShow = CABIN_ORDER.filter((c) => availableCabins.has(c));

  // Apply cabin + time filters
  const filtered = flights.filter((f) => {
    if (timeFilter && getTimeOfDay(f.departureTime) !== timeFilter) return false;
    if (cabinFilter && f.cabin !== cabinFilter) return false;
    return true;
  });

  // Compute primary results and "more options" (other-date flights) client-side
  let primary: FlightOffer[];
  let extraOptions: FlightOffer[] = [];

  if (exactDepartureDate) {
    // Exact date: show flights on that date; cheaper flights from ±3 days go into extras
    primary = filtered.filter((f) => f.departureTime.slice(0, 10) === exactDepartureDate);
    const cheapestPrimary = primary.length > 0 ? parseFloat(primary[0].price) : Infinity;
    extraOptions = filtered
      .filter((f) => f.departureTime.slice(0, 10) !== exactDepartureDate)
      .filter((f) => parseFloat(f.price) < cheapestPrimary)
      .slice(0, 5);
  } else {
    // Range: top 10 cheapest; show extras from other days only if all 10 are on the same day
    primary = filtered.slice(0, 10);
    const primaryDates = new Set(primary.map((f) => f.departureTime.slice(0, 10)));
    if (primaryDates.size === 1) {
      const seenDates = new Set<string>();
      for (const f of filtered.slice(10)) {
        const d = f.departureTime.slice(0, 10);
        if (!primaryDates.has(d) && !seenDates.has(d)) {
          extraOptions.push(f);
          seenDates.add(d);
          if (extraOptions.length === 5) break;
        }
      }
    }
  }

  // Budget split on primary only
  const withinBudget = maxPrice ? primary.filter((f) => parseFloat(f.price) <= maxPrice) : null;
  const overBudget = maxPrice ? primary.filter((f) => parseFloat(f.price) > maxPrice) : null;

  function FilterBar<T extends string>({
    label, allLabel, options, active, available, getLabel, onSelect: onSelectFilter,
  }: {
    label: string;
    allLabel: string;
    options: T[];
    active: T | null;
    available: Set<T>;
    getLabel: (v: T) => string;
    onSelect: (v: T | null) => void;
  }) {
    return (
      <div className="mb-4">
        <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">{label}</p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onSelectFilter(null)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              active === null
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-gray-300 text-gray-600 hover:border-indigo-400 hover:text-indigo-600'
            }`}
          >
            {allLabel}
          </button>
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => onSelectFilter(opt === active ? null : opt)}
              disabled={!available.has(opt)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                active === opt
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-gray-300 text-gray-600 hover:border-indigo-400 hover:text-indigo-600'
              }`}
            >
              {getLabel(opt)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  function FlightList({ items }: { items: FlightOffer[] }) {
    return (
      <div className="flex flex-col gap-3">
        {items.map((f) => (
          <FlightCard key={f.id} flight={f} onSelect={onSelect} selected={f.id === selectedFlightId} />
        ))}
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Summary */}
      <p className="text-gray-500 text-sm mb-3">{summary}</p>

      {/* Tip */}
      {tip && (
        <div className="mb-5 flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <span className="text-amber-500 text-base leading-none mt-0.5">💡</span>
          <p className="text-sm text-amber-800 font-medium">{tip}</p>
        </div>
      )}

      {flights.length > 0 && (
        <>
          {/* Cabin filter — always visible */}
          {cabinsToShow.length > 0 && (
            <FilterBar
              label="Cabin class"
              allLabel="All classes"
              options={cabinsToShow}
              active={cabinFilter}
              available={availableCabins}
              getLabel={(c) => CABIN_LABELS[c] ?? c}
              onSelect={setCabinFilter}
            />
          )}

          {/* Time-of-day filter */}
          <FilterBar
            label="Departure time"
            allLabel="All times"
            options={TIME_FILTERS}
            active={timeFilter}
            available={availableTimeBuckets}
            getLabel={(t) => TIME_OF_DAY_LABELS[t]}
            onSelect={setTimeFilter}
          />

          {/* Primary results */}
          {primary.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="text-lg font-medium">No flights match these filters</p>
              <button
                onClick={() => { setTimeFilter(null); setCabinFilter(null); }}
                className="mt-2 text-sm text-indigo-600 hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : withinBudget !== null ? (
            // Budget mode
            <>
              {withinBudget.length > 0 ? (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-green-700">Within your budget</span>
                    <span className="text-xs text-gray-400">under ${maxPrice?.toLocaleString()}</span>
                  </div>
                  <FlightList items={withinBudget} />
                </div>
              ) : (
                <p className="text-sm text-gray-500 mb-4">No flights found within your ${maxPrice?.toLocaleString()} budget.</p>
              )}
              {overBudget && overBudget.length > 0 && (
                <div className="mt-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-1 h-px bg-gray-200" />
                    <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">More options</span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>
                  <FlightList items={overBudget} />
                </div>
              )}
            </>
          ) : (
            <FlightList items={primary} />
          )}

          {/* Other-date extras */}
          {extraOptions.length > 0 && (
            <div className="mt-6">
              <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                <span className="text-amber-500 text-base leading-none mt-0.5">💡</span>
                <p className="text-sm text-amber-800 font-medium">Consider these cheaper flights too</p>
              </div>
              <FlightList items={extraOptions} />
            </div>
          )}
        </>
      )}

      {flights.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <p className="text-4xl mb-3">✈</p>
          <p className="text-lg font-medium">No flights found</p>
          <p className="text-sm mt-1">{summary}</p>
        </div>
      )}
    </div>
  );
}
