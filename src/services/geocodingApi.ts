import type { GeocodingCityResult } from '../types/weather';

const GEOCODING_SEARCH_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';
const SEARCH_CACHE_TTL_MS = 30 * 60 * 1000;

interface SearchCacheEntry {
  results: GeocodingCityResult[];
  timestamp: number;
}

const searchCache: Record<string, SearchCacheEntry> = {};

export async function searchCities(
  query: string,
  signal?: AbortSignal
): Promise<GeocodingCityResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = trimmed.toLowerCase();
  const cached = searchCache[cacheKey];
  if (cached && Date.now() - cached.timestamp < SEARCH_CACHE_TTL_MS) {
    return cached.results;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('You appear to be offline. City search requires an internet connection.');
  }

  const url = new URL(GEOCODING_SEARCH_ENDPOINT);
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '5');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) {
    throw new Error(`City search failed (${response.status}). Please try again.`);
  }

  const payload = (await response.json()) as { results?: GeocodingCityResult[] };
  const results = payload.results ?? [];

  searchCache[cacheKey] = { results, timestamp: Date.now() };
  return results;
}

export interface ReverseGeocodeResult {
  city: string;
  region: string;
  country: string;
  formattedAddress: string;
  quotaExceeded?: boolean;
}

const reverseGeocodeCache: Record<string, ReverseGeocodeResult> = {};

/**
 * Calls our server-side reverse geocoding proxy (/api/reverse-geocode),
 * which invokes the Google Maps Geocoding REST API securely without CORS issues.
 */
export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<ReverseGeocodeResult | null> {
  const key = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  if (reverseGeocodeCache[key]) {
    return reverseGeocodeCache[key];
  }

  const url = `/api/reverse-geocode?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`;
  const response = await fetch(url, { signal });

  if (response.status === 429) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return { city: '', region: '', country: '', formattedAddress: '', quotaExceeded: true };
  }

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as ReverseGeocodeResult & { error?: string; quotaExceeded?: boolean };
  if (payload.quotaExceeded) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return { city: '', region: '', country: '', formattedAddress: '', quotaExceeded: true };
  }

  if (!payload.city && !payload.region && !payload.country && !payload.formattedAddress) {
    return null;
  }

  const clean: ReverseGeocodeResult = {
    city: payload.city || '',
    region: payload.region || '',
    country: payload.country || '',
    formattedAddress: payload.formattedAddress || '',
  };

  reverseGeocodeCache[key] = clean;
  return clean;
}
