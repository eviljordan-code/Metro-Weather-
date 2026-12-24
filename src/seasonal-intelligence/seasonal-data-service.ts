import { SeasonalTtlCache } from './seasonal-cache.ts';
import type { DustAerosolSnapshot, SeasonalWeatherSnapshot } from './seasonal-types.ts';

const ALLOWED_OPEN_METEO_HOSTS = new Set([
  'air-quality-api.open-meteo.com',
  'api.open-meteo.com',
]);

const AIR_QUALITY_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';

const FETCH_TIMEOUT_MS = 7000;
const dustCache = new SeasonalTtlCache<DustAerosolSnapshot>(30 * 60 * 1000, 120);

export function validateCoordinates(lat: unknown, lng: unknown): { lat: number; lng: number } | null {
  const numLat = typeof lat === 'number' ? lat : Number(lat);
  const numLng = typeof lng === 'number' ? lng : Number(lng);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return null;
  if (numLat < -90 || numLat > 90 || numLng < -180 || numLng > 180) return null;
  return { lat: numLat, lng: numLng };
}

function asFiniteNumber(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function asNumberArray(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0));
}

function asNullableNumberArray(raw: unknown): Array<number | null> {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null));
}

function asStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === 'string');
}

function assertAllowedUrl(url: URL): void {
  if (url.protocol !== 'https:' || !ALLOWED_OPEN_METEO_HOSTS.has(url.hostname)) {
    throw new Error('Blocked request to unexpected upstream host.');
  }
}

async function fetchJsonWithTimeout(url: URL, timeoutMs = FETCH_TIMEOUT_MS): Promise<unknown> {
  assertAllowedUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Upstream returned HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function unavailableDust(reason: string): DustAerosolSnapshot {
  return {
    available: false,
    source: 'Copernicus CAMS via Open-Meteo Air Quality API',
    unavailableReason: reason,
    currentDustUgm3: null,
    currentPm10Ugm3: null,
    currentPm25Ugm3: null,
    currentAod: null,
    currentEuropeanAqi: null,
    currentUsAqi: null,
    peakDustNext72hUgm3: null,
    avgDustNext72hUgm3: null,
    peakAodNext72h: null,
    peakPm10Next72hUgm3: null,
    dustTrend: 'unavailable',
    forecastHoursCount: 0,
  };
}

function computeDustTrend(
  hourlyDust: Array<number | null>,
  startIdx: number
): DustAerosolSnapshot['dustTrend'] {
  const first = hourlyDust
    .slice(startIdx, startIdx + 24)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const later = hourlyDust
    .slice(startIdx + 24, startIdx + 72)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  if (first.length < 6 || later.length < 12) return 'unavailable';
  const avgFirst = first.reduce((a, b) => a + b, 0) / first.length;
  const avgLater = later.reduce((a, b) => a + b, 0) / later.length;
  const diff = avgLater - avgFirst;

  if (diff >= Math.max(20, avgFirst * 0.22)) return 'rising';
  if (diff <= -Math.max(20, avgFirst * 0.22)) return 'easing';
  return 'steady';
}

/**
 * Fetches real Copernicus CAMS dust, aerosol optical depth, and particulate readings
 * from Open-Meteo Air Quality API with bounded caching and strict timeouts.
 */
export async function fetchDustAerosolSnapshot(
  lat: number,
  lng: number,
  options?: { forceRefresh?: boolean }
): Promise<DustAerosolSnapshot> {
  const valid = validateCoordinates(lat, lng);
  if (!valid) return unavailableDust('Invalid coordinates provided.');

  const key = SeasonalTtlCache.coordKey(valid.lat, valid.lng, 'cams');
  if (!options?.forceRefresh) {
    const cached = dustCache.get(key);
    if (cached) return cached;
  }

  try {
    const url = new URL(AIR_QUALITY_ENDPOINT);
    url.searchParams.set('latitude', valid.lat.toFixed(4));
    url.searchParams.set('longitude', valid.lng.toFixed(4));
    url.searchParams.set(
      'current',
      'dust,pm10,pm2_5,aerosol_optical_depth,european_aqi,us_aqi'
    );
    url.searchParams.set('hourly', 'dust,pm10,pm2_5,aerosol_optical_depth');
    url.searchParams.set('forecast_days', '5');
    url.searchParams.set('timezone', 'auto');

    const raw = (await fetchJsonWithTimeout(url)) as Record<string, unknown>;
    const current = raw?.current as Record<string, unknown> | undefined;
    const hourly = raw?.hourly as Record<string, unknown> | undefined;
    if (!current || !hourly) {
      return unavailableDust('Dust monitoring data is currently unavailable.');
    }

    const times = asStringArray(hourly.time);
    const currentTime = typeof current.time === 'string' ? current.time : '';
    const hourPrefix = currentTime.slice(0, 13);
    const startIdx = Math.max(0, times.findIndex((t) => t.startsWith(hourPrefix)));

    const hourlyDust = asNullableNumberArray(hourly.dust);
    const hourlyPm10 = asNullableNumberArray(hourly.pm10);
    const hourlyAod = asNullableNumberArray(hourly.aerosol_optical_depth);

    const dust72 = hourlyDust
      .slice(startIdx, startIdx + 72)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const pm10_72 = hourlyPm10
      .slice(startIdx, startIdx + 72)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const aod72 = hourlyAod
      .slice(startIdx, startIdx + 72)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

    const currentDust = asFiniteNumber(current.dust);
    const currentPm10 = asFiniteNumber(current.pm10);
    const currentPm25 = asFiniteNumber(current.pm2_5);
    const currentAod = asFiniteNumber(current.aerosol_optical_depth);

    if (
      currentDust === null &&
      currentPm10 === null &&
      currentAod === null &&
      dust72.length === 0
    ) {
      return unavailableDust('Dust monitoring data is currently unavailable.');
    }

    const snapshot: DustAerosolSnapshot = {
      available: true,
      source: 'Copernicus CAMS via Open-Meteo Air Quality API',
      fetchedAt: new Date().toISOString(),
      currentDustUgm3: currentDust !== null ? Math.round(currentDust * 10) / 10 : null,
      currentPm10Ugm3: currentPm10 !== null ? Math.round(currentPm10 * 10) / 10 : null,
      currentPm25Ugm3: currentPm25 !== null ? Math.round(currentPm25 * 10) / 10 : null,
      currentAod: currentAod !== null ? Math.round(currentAod * 100) / 100 : null,
      currentEuropeanAqi: asFiniteNumber(current.european_aqi),
      currentUsAqi: asFiniteNumber(current.us_aqi),
      peakDustNext72hUgm3: dust72.length > 0 ? Math.round(Math.max(...dust72) * 10) / 10 : null,
      avgDustNext72hUgm3:
        dust72.length > 0
          ? Math.round((dust72.reduce((a, b) => a + b, 0) / dust72.length) * 10) / 10
          : null,
      peakAodNext72h: aod72.length > 0 ? Math.round(Math.max(...aod72) * 100) / 100 : null,
      peakPm10Next72hUgm3: pm10_72.length > 0 ? Math.round(Math.max(...pm10_72) * 10) / 10 : null,
      dustTrend: computeDustTrend(hourlyDust, startIdx),
      forecastHoursCount: dust72.length,
    };

    dustCache.set(key, snapshot);
    return snapshot;
  } catch (err) {
    const message =
      (err as Error)?.name === 'AbortError'
        ? 'Dust monitoring request timed out.'
        : 'Dust monitoring data is currently unavailable.';
    return unavailableDust(message);
  }
}

/**
 * Fetches Open-Meteo Forecast snapshot when the caller does not pass an existing forecast.
 * Keeps seasonal API standalone-capable for direct testing and serverless calls.
 */
export async function fetchSeasonalWeatherSnapshot(
  lat: number,
  lng: number
): Promise<SeasonalWeatherSnapshot> {
  const valid = validateCoordinates(lat, lng);
  if (!valid) throw new Error('Invalid coordinates.');

  const url = new URL(FORECAST_ENDPOINT);
  url.searchParams.set('latitude', valid.lat.toFixed(4));
  url.searchParams.set('longitude', valid.lng.toFixed(4));
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'precipitation',
      'snowfall',
      'weather_code',
      'cloud_cover',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'pressure_msl',
      'dew_point_2m',
    ].join(',')
  );
  url.searchParams.set(
    'hourly',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'precipitation',
      'snowfall',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'visibility',
      'dew_point_2m',
      'pressure_msl',
    ].join(',')
  );
  url.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'snowfall_sum',
      'wind_speed_10m_max',
    ].join(',')
  );
  url.searchParams.set('forecast_days', '7');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('temperature_unit', 'celsius');
  url.searchParams.set('wind_speed_unit', 'kmh');
  url.searchParams.set('precipitation_unit', 'mm');

  const raw = (await fetchJsonWithTimeout(url)) as Record<string, unknown>;
  const normalized = normalizeOpenMeteoForecast(raw);
  if (!normalized) {
    throw new Error('Incomplete forecast data received from Open-Meteo.');
  }
  return normalized;
}

/**
 * Safely validates and normalizes an Open-Meteo forecast JSON object (either
 * fetched server-side or forwarded from the Metro Weather client to avoid
 * duplicate Open-Meteo forecast calls).
 */
export function normalizeOpenMeteoForecast(raw: unknown): SeasonalWeatherSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const lat = asFiniteNumber(obj.latitude);
  const lng = asFiniteNumber(obj.longitude);
  if (lat === null || lng === null || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  const current = obj.current as Record<string, unknown> | undefined;
  const hourly = obj.hourly as Record<string, unknown> | undefined;
  const daily = obj.daily as Record<string, unknown> | undefined;
  if (!current || !hourly || !daily) return null;

  const currentTemp = asFiniteNumber(current.temperature_2m);
  const currentRh = asFiniteNumber(current.relative_humidity_2m);
  const currentWind = asFiniteNumber(current.wind_speed_10m);
  const currentWindDir = asFiniteNumber(current.wind_direction_10m);
  const currentTimeIso = typeof current.time === 'string' ? current.time : '';

  if (
    currentTemp === null ||
    currentRh === null ||
    currentWind === null ||
    currentWindDir === null ||
    !currentTimeIso
  ) {
    return null;
  }

  const hourlyTime = asStringArray(hourly.time);
  const visibilityArr = asNullableNumberArray(hourly.visibility);
  const hourPrefix = currentTimeIso.slice(0, 13);
  const curIdx = Math.max(0, hourlyTime.findIndex((t) => t.startsWith(hourPrefix)));
  const currentVisibilityMeters = visibilityArr[curIdx] ?? null;

  return {
    latitude: lat,
    longitude: lng,
    elevationMeters: asFiniteNumber(obj.elevation),
    timezone: typeof obj.timezone === 'string' ? obj.timezone : 'UTC',
    currentTimeIso,
    current: {
      temperatureC: currentTemp,
      apparentTempC: asFiniteNumber(current.apparent_temperature) ?? currentTemp,
      relativeHumidity: currentRh,
      dewPointC: asFiniteNumber(current.dew_point_2m),
      pressureHpa: asFiniteNumber(current.pressure_msl) ?? asFiniteNumber(current.surface_pressure),
      windSpeedKmh: currentWind,
      windDirectionDeg: currentWindDir,
      windGustsKmh: asFiniteNumber(current.wind_gusts_10m) ?? currentWind,
      visibilityMeters: currentVisibilityMeters,
      cloudCover: asFiniteNumber(current.cloud_cover) ?? 0,
      weatherCode: asFiniteNumber(current.weather_code) ?? 0,
      snowfallCm: asFiniteNumber(current.snowfall),
      precipitationMm: asFiniteNumber(current.precipitation) ?? 0,
    },
    hourly: {
      time: hourlyTime,
      temperatureC: asNumberArray(hourly.temperature_2m),
      relativeHumidity: asNumberArray(hourly.relative_humidity_2m),
      dewPointC: asNullableNumberArray(hourly.dew_point_2m),
      pressureHpa: asNullableNumberArray(hourly.pressure_msl),
      windSpeedKmh: asNumberArray(hourly.wind_speed_10m),
      windDirectionDeg: asNullableNumberArray(hourly.wind_direction_10m),
      windGustsKmh: asNullableNumberArray(hourly.wind_gusts_10m),
      visibilityMeters: visibilityArr,
      weatherCode: asNumberArray(hourly.weather_code),
      snowfallCm: asNullableNumberArray(hourly.snowfall),
      precipitationMm: asNumberArray(hourly.precipitation),
    },
    daily: {
      time: asStringArray(daily.time),
      weatherCode: asNumberArray(daily.weather_code),
      tempMaxC: asNumberArray(daily.temperature_2m_max),
      tempMinC: asNumberArray(daily.temperature_2m_min),
      precipSumMm: asNullableNumberArray(daily.precipitation_sum),
      windMaxKmh: asNumberArray(daily.wind_speed_10m_max),
      snowfallSumCm: asNullableNumberArray(daily.snowfall_sum),
    },
  };
}
