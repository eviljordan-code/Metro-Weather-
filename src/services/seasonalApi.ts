import { SeasonalTtlCache } from '../seasonal-intelligence/seasonal-cache';
import { classifySeasonalConditions } from '../seasonal-intelligence/seasonal-classifier';
import { normalizeOpenMeteoForecast } from '../seasonal-intelligence/seasonal-data-service';
import type { DustAerosolSnapshot, SeasonalAnalysisResult } from '../seasonal-intelligence/seasonal-types';
import type { WeatherForecastResponse } from '../types/weather';

const clientCache = new SeasonalTtlCache<SeasonalAnalysisResult>(20 * 60 * 1000, 60);

function buildCompactForecastPayload(forecast: WeatherForecastResponse) {
  return {
    latitude: forecast.latitude,
    longitude: forecast.longitude,
    elevation: forecast.elevation,
    timezone: forecast.timezone,
    current: {
      time: forecast.current.time,
      temperature_2m: forecast.current.temperature_2m,
      apparent_temperature: forecast.current.apparent_temperature,
      relative_humidity_2m: forecast.current.relative_humidity_2m,
      dew_point_2m: forecast.current.dew_point_2m,
      pressure_msl: forecast.current.pressure_msl,
      surface_pressure: forecast.current.surface_pressure,
      wind_speed_10m: forecast.current.wind_speed_10m,
      wind_direction_10m: forecast.current.wind_direction_10m,
      wind_gusts_10m: forecast.current.wind_gusts_10m,
      cloud_cover: forecast.current.cloud_cover,
      weather_code: forecast.current.weather_code,
      snowfall: forecast.current.snowfall,
      precipitation: forecast.current.precipitation,
    },
    hourly: {
      time: forecast.hourly.time,
      temperature_2m: forecast.hourly.temperature_2m,
      relative_humidity_2m: forecast.hourly.relative_humidity_2m,
      dew_point_2m: forecast.hourly.dew_point_2m,
      pressure_msl: forecast.hourly.pressure_msl,
      wind_speed_10m: forecast.hourly.wind_speed_10m,
      wind_direction_10m: forecast.hourly.wind_direction_10m,
      wind_gusts_10m: forecast.hourly.wind_gusts_10m,
      visibility: forecast.hourly.visibility,
      weather_code: forecast.hourly.weather_code,
      snowfall: forecast.hourly.snowfall,
      precipitation: forecast.hourly.precipitation,
    },
    daily: {
      time: forecast.daily.time,
      weather_code: forecast.daily.weather_code,
      temperature_2m_max: forecast.daily.temperature_2m_max,
      temperature_2m_min: forecast.daily.temperature_2m_min,
      precipitation_sum: forecast.daily.precipitation_sum,
      snowfall_sum: forecast.daily.snowfall_sum,
      wind_speed_10m_max: forecast.daily.wind_speed_10m_max,
    },
  };
}

function unavailableDustFallback(): DustAerosolSnapshot {
  return {
    available: false,
    source: 'Copernicus CAMS via Open-Meteo Air Quality API',
    unavailableReason: 'Dust monitoring data is currently unavailable.',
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

export async function fetchSeasonalIntelligence(params: {
  latitude: number;
  longitude: number;
  forecast: WeatherForecastResponse;
  forceRefresh?: boolean;
  signal?: AbortSignal;
}): Promise<{ result: SeasonalAnalysisResult; fromFallback: boolean }> {
  const { latitude, longitude, forecast, forceRefresh, signal } = params;
  const cacheKey = SeasonalTtlCache.coordKey(latitude, longitude, forecast.current.time.slice(0, 13));

  if (!forceRefresh) {
    const cached = clientCache.get(cacheKey);
    if (cached) {
      return { result: cached, fromFallback: false };
    }
  }

  try {
    const compactForecast = buildCompactForecastPayload(forecast);
    const res = await fetch('/api/seasonal-intelligence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        latitude,
        longitude,
        forceRefresh: Boolean(forceRefresh),
        forecast: compactForecast,
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Seasonal service returned ${res.status}`);
    }

    const data = (await res.json()) as { result?: SeasonalAnalysisResult };
    if (!data?.result) {
      throw new Error('Incomplete seasonal response');
    }

    clientCache.set(cacheKey, data.result);
    return { result: data.result, fromFallback: false };
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw err;
    }

    // Graceful degradation: evaluate locally from the live Open-Meteo forecast
    // while honestly marking CAMS dust monitoring unavailable.
    const normalized = normalizeOpenMeteoForecast(forecast);
    if (!normalized) {
      throw new Error('Seasonal intelligence is temporarily unavailable.');
    }
    const fallbackResult = classifySeasonalConditions(normalized, unavailableDustFallback());
    return { result: fallbackResult, fromFallback: true };
  }
}
