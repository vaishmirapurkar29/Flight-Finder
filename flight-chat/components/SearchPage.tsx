'use client';

import { useState } from 'react';
import SearchInput from './SearchInput';
import FlightResults from './FlightResults';
import TripSummary from './TripSummary';
import { shiftDate } from '@/lib/utils';
import type { SearchResponse, FlightOffer, FlightSearchParams } from '@/lib/types';

type Status = 'idle' | 'loading' | 'outbound' | 'loading-return' | 'return' | 'complete' | 'error';

function exactDateOf(params: FlightSearchParams): string | null {
  const s = params.departureDateStart;
  const e = params.departureDateEnd ?? s;
  return s && s === e ? s : null;
}


export default function SearchPage() {
  const [status, setStatus] = useState<Status>('idle');
  const [outboundResults, setOutboundResults] = useState<SearchResponse | null>(null);
  const [returnResults, setReturnResults] = useState<SearchResponse | null>(null);
  const [selectedOutbound, setSelectedOutbound] = useState<FlightOffer | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<FlightOffer | null>(null);
  const [inputError, setInputError] = useState<string | undefined>();
  const [errorMessage, setErrorMessage] = useState<string>('');

  const isRoundTrip = !!(outboundResults?.searchParams.returnDateStart);

  async function handleSearch(query: string) {
    setInputError(undefined);
    setStatus('loading');

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        if (res.status === 422) {
          setInputError(data.error);
          setStatus('idle');
        } else {
          setErrorMessage(data.error ?? 'Something went wrong.');
          setStatus('error');
        }
        return;
      }

      setOutboundResults(data);
      setStatus('outbound');
    } catch {
      setErrorMessage('Could not connect to the flight search service. Please try again.');
      setStatus('error');
    }
  }

  async function handleSelectOutbound(flight: FlightOffer) {
    setSelectedOutbound(flight);

    if (!isRoundTrip) {
      setStatus('complete');
      return;
    }

    setStatus('loading-return');

    // If trip duration is given, pin the return date to exactly outbound_date + duration
    const params = outboundResults!.searchParams;
    let returnSearchParams = { ...params };
    if (params.tripDurationDays != null) {
      const exactReturn = shiftDate(flight.departureTime.slice(0, 10), params.tripDurationDays);
      returnSearchParams = { ...returnSearchParams, returnDateStart: exactReturn, returnDateEnd: exactReturn };
    }

    try {
      const res = await fetch('/api/return', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedOutbound: flight, searchParams: returnSearchParams }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setErrorMessage(data.error ?? 'Could not load return flights.');
        setStatus('error');
        return;
      }

      setReturnResults(data);
      setStatus('return');
    } catch {
      setErrorMessage('Could not connect to the flight search service. Please try again.');
      setStatus('error');
    }
  }

  function handleSelectReturn(flight: FlightOffer) {
    setSelectedReturn(flight);
    setStatus('complete');
  }

  function handleReset() {
    setStatus('idle');
    setOutboundResults(null);
    setReturnResults(null);
    setSelectedOutbound(null);
    setSelectedReturn(null);
    setInputError(undefined);
    setErrorMessage('');
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-5">
          <div className="flex items-center gap-2">
            <span className="text-2xl">✈</span>
            <div>
              <h1 className="text-xl font-bold text-gray-900">FlightFinder</h1>
              <p className="text-xs text-gray-500">Describe your trip, we&apos;ll find the flights</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">

        {(status === 'idle' || status === 'loading') && (
          <SearchInput onSearch={handleSearch} isLoading={status === 'loading'} error={inputError} />
        )}

        {(status === 'outbound' || status === 'loading-return') && outboundResults && (
          <div>
            {isRoundTrip && (
              <div className="mb-4">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
                  Step 1 of 2 — Pick your outbound flight
                </span>
              </div>
            )}
            <FlightResults
              summary={outboundResults.summary}
              flights={outboundResults.flightResults}
              tip={outboundResults.tip}
              maxPrice={outboundResults.maxPrice}
              defaultCabinFilter={outboundResults.searchParams.travelClass ?? null}
              exactDepartureDate={exactDateOf(outboundResults.searchParams)}
              onSelect={status === 'outbound' ? handleSelectOutbound : undefined}
              selectedFlightId={selectedOutbound?.id ?? null}
            />
            {status === 'loading-return' && (
              <div className="mt-6 flex items-center gap-3 text-sm text-indigo-600">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Loading return flights...
              </div>
            )}
            <button onClick={handleReset} className="mt-8 flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium">
              ← Search again
            </button>
          </div>
        )}

        {status === 'return' && returnResults && selectedOutbound && (
          <div>
            <div className="mb-4">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
                Step 2 of 2 — Pick your return flight
              </span>
            </div>
            <div className="mb-5 p-3 bg-white border border-gray-200 rounded-xl flex items-center justify-between gap-4 text-sm">
              <div className="text-gray-600">
                <span className="font-medium text-gray-900">Outbound:</span>{' '}
                {selectedOutbound.origin} → {selectedOutbound.destination},{' '}
                {selectedOutbound.airline} · ${parseFloat(selectedOutbound.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </div>
              <button
                onClick={() => { setSelectedOutbound(null); setStatus('outbound'); }}
                className="text-xs text-indigo-600 hover:underline flex-shrink-0"
              >
                Change
              </button>
            </div>
            <FlightResults
              summary={returnResults.summary}
              flights={returnResults.flightResults}
              tip={returnResults.tip}
              maxPrice={returnResults.maxPrice}
              defaultCabinFilter={returnResults.searchParams.travelClass ?? null}
              exactDepartureDate={exactDateOf(returnResults.searchParams)}
              onSelect={handleSelectReturn}
              selectedFlightId={selectedReturn?.id ?? null}
            />
            <button onClick={handleReset} className="mt-8 flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium">
              ← Search again
            </button>
          </div>
        )}

        {status === 'complete' && selectedOutbound && (
          <div>
            {selectedReturn ? (
              <TripSummary outbound={selectedOutbound} returnFlight={selectedReturn} />
            ) : (
              <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                <p className="text-sm font-semibold text-indigo-900 mb-1">Your flight</p>
                <p className="text-sm text-indigo-800">
                  {selectedOutbound.origin} → {selectedOutbound.destination} ·{' '}
                  {selectedOutbound.airline} · ${parseFloat(selectedOutbound.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
              </div>
            )}
            <div className="text-center py-4">
              <p className="text-sm text-gray-500 mb-4">
                This app shows real flight options — booking happens on the airline&apos;s site.
              </p>
              <button onClick={handleReset} className="py-2 px-6 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl">
                Search again
              </button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center py-12">
            <p className="text-4xl mb-3">⚠</p>
            <p className="text-gray-700 mb-4">{errorMessage}</p>
            <button onClick={handleReset} className="py-2 px-5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg">
              Try again
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
