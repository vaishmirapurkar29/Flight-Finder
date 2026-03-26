'use client';

import { useState, FormEvent } from 'react';

interface Props {
  onSearch: (query: string) => void;
  isLoading: boolean;
  error?: string;
}

const MAX_LENGTH = 300;

const EXAMPLES = [
  'New York to London, late April, return early May, non-stop, under $800',
  'Los Angeles to Tokyo, early June one-way, economy, under $1200',
  'Chicago to Paris, depart mid-May, return end of May, business class',
];

export default function SearchInput({ onSearch, isLoading, error }: Props) {
  const [query, setQuery] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed && !isLoading) {
      onSearch(trimmed);
    }
  }

  const isNearLimit = query.length >= MAX_LENGTH - 50;

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">

      {/* Heading */}
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold text-gray-700">Describe your flight in plain English</p>
        <span className="text-xs text-gray-400">300 char limit</span>
      </div>

      {/* Textarea */}
      <div className="relative">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={MAX_LENGTH}
          rows={3}
          disabled={isLoading}
          placeholder={`e.g. "${EXAMPLES[0]}"`}
          className="w-full px-4 py-3 pr-16 text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 text-sm leading-relaxed"
        />
        <span className={`absolute bottom-3 right-3 text-xs ${isNearLimit ? 'text-orange-500 font-medium' : 'text-gray-400'}`}>
          {query.length}/{MAX_LENGTH}
        </span>
      </div>

      {/* Inline error */}
      {error && (
        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={!query.trim() || isLoading || query.length > MAX_LENGTH}
        className="mt-3 w-full py-3 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Searching flights...
          </>
        ) : (
          <>Search Flights →</>
        )}
      </button>

      {/* Examples */}
      <div className="mt-4">
        <p className="text-xs text-gray-400 mb-2">Try an example:</p>
        <div className="flex flex-col gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setQuery(ex)}
              disabled={isLoading}
              className="text-left text-xs text-indigo-600 hover:text-indigo-800 hover:underline disabled:text-gray-400 disabled:no-underline"
            >
              &quot;{ex}&quot;
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
