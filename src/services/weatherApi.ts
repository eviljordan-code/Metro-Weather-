import type { WeatherForecastResponse } from '../types/weather';

const WEATHER_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

interface CacheEntry {
  data: WeatherForecastResponse;
  timestamp: number;
}

const forecastCache: Record<string, CacheEntry> = {};

function makeCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

export async function fetchWeatherForecast(
  latitude: number,
  longitude: number,
  options?: { forceRefresh?: boolean; signal?: AbortSignal }
): Promise<{ data: WeatherForecastResponse; fromCache: boolean }> {
  const key = makeCacheKey(latitude, longitude);
  const now = Date.now();

  if (!options?.forceRefresh) {
    const cached = forecastCache[key];
    if (cached && now - cached.timestamp < CACHE_TTL_MS) {
      return { data: cached.data, fromCache: true };
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('You appear to be offline. Check your internet connection and try again.');
  }

  const url = new URL(WEATHER_ENDPOINT);
  url.searchParams.set('latitude', latitude.toFixed(4));
  url.searchParams.set('longitude', longitude.toFixed(4));
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'rain',
      'showers',
      'snowfall',
      'weather_code',
      'cloud_cover',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'pressure_msl',
      'surface_pressure',
      'dew_point_2m',
    ].join(',')
  );
  url.searchParams.set(
    'hourly',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'is_day',
      'visibility',
      'uv_index',
      'dew_point_2m',
      'pressure_msl',
      'cloud_cover',
      'snowfall',
    ].join(',')
  );
  url.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'daylight_duration',
      'uv_index_max',
      'precipitation_probability_max',
      'precipitation_sum',
      'snowfall_sum',
      'wind_speed_10m_max',
      'wind_gusts_10m_max',
    ].join(',')
  );
  url.searchParams.set('forecast_days', '7');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('temperature_unit', 'celsius');
  url.searchParams.set('wind_speed_unit', 'kmh');
  url.searchParams.set('precipitation_unit', 'mm');

  const response = await fetch(url.toString(), { signal: options?.signal });

  if (!response.ok) {
    throw new Error(`Weather service returned an error (${response.status}). Please try again shortly.`);
  }

  const data = (await response.json()) as WeatherForecastResponse;

  if (!data || !data.current || !data.hourly || !data.daily) {
    throw new Error('Received an incomplete response from the weather service.');
  }

  forecastCache[key] = { data, timestamp: now };
  return { data, fromCache: false };
}
