export interface FlightSearchParams {
  originLocationCode: string | null;
  destinationLocationCode: string | null;
  departureDateStart: string | null;
  departureDateEnd: string | null;
  returnDateStart: string | null;
  returnDateEnd: string | null;
  tripDurationDays: number | null;
  adults: number;
  travelClass: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST' | null;
  maxPrice: number | null;
  nonStop: boolean | null;
  currencyCode: string;
  max: number;
}

export interface FlightOffer {
  id: string;
  airline: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: number;
  price: string;
  currency: string;
  cabin: string;
}

export interface SearchResponse {
  summary: string;
  flightResults: FlightOffer[];
  searchParams: FlightSearchParams;
  maxPrice: number | null;
  tip?: string;
  error?: string;
}

export interface MissingInfoResponse {
  missingInfo: string;
}
