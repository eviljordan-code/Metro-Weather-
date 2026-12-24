import {
  convertTemp,
  formatLocalDateAndTime,
  formatVisibility,
  formatWallClockTime,
  formatWindDirection,
  getWeatherInfo,
} from '../utils/weatherCodes';
import { buildSeasonalAiSummary } from '../seasonal-intelligence/seasonal-classifier';
import type {
  SeasonalAiContextSummary,
  SeasonalAnalysisResult,
} from '../seasonal-intelligence/seasonal-types';
import type {
  DailyItem,
  HourlyItem,
  SelectedLocation,
  TempUnit,
  WeatherAiAnalysis,
  WeatherForecastResponse,
} from '../types/weather';

export interface WeatherAiContextPayload {
  location: {
    name: string;
    region?: string;
    country?: string;
    latitude: number;
    longitude: number;
    timezone: string;
    localDate: string;
    localTime: string;
  };
  unit: TempUnit;
  temperatureUnitLabel: string;
  current: {
    temperature: number;
    feelsLike: number;
    condition: string;
    isDay: boolean;
    humidityPercent: number;
    dewPoint: number | null;
    windSpeedKmh: number;
    windDirection: string;
    windDirectionDegrees: number;
    windGustsKmh: number;
    pressureHpa: number | null;
    cloudCoverPercent: number;
    visibility: string | null;
    currentUvIndex: number | null;
    precipitationMm: number;
    rainMm: number;
    showersMm: number;
    snowfallCm: number;
  };
  todaySun: {
    sunrise: string;
    sunset: string;
    daylightDurationMinutes: number | null;
    uvIndexMax: number | null;
  };
  hourlyNext24Hours: Array<{
    time: string;
    temp: number;
    condition: string;
    humidityPercent: number;
    precipProbabilityPercent: number | null;
    precipMm: number;
    windSpeedKmh: number;
    windGustsKmh: number | null;
    uvIndex: number | null;
    cloudCoverPercent: number | null;
    visibility: string | null;
    pressureHpa: number | null;
  }>;
  sevenDayForecast: Array<{
    day: string;
    date: string;
    condition: string;
    high: number;
    low: number;
    precipProbabilityMaxPercent: number | null;
    precipSumMm: number | null;
    windMaxKmh: number;
    windGustsMaxKmh: number | null;
    uvMax: number | null;
    sunrise: string;
    sunset: string;
  }>;
  seasonalIntelligence?: SeasonalAiContextSummary | null;
}

export function buildWeatherAiContext(params: {
  location: SelectedLocation;
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  dailyItems: DailyItem[];
  currentVisibilityMeters: number | null;
  currentUvIndex: number | null;
  currentPressureHpa: number | null;
  currentDewPointC: number | null;
  unit: TempUnit;
  now: Date;
  seasonalResult?: SeasonalAnalysisResult | null;
}): WeatherAiContextPayload {
  const {
    location,
    forecast,
    hourlyItems,
    dailyItems,
    currentVisibilityMeters,
    currentUvIndex,
    currentPressureHpa,
    currentDewPointC,
    unit,
    now,
    seasonalResult,
  } = params;

  const { date, time } = formatLocalDateAndTime(now, forecast.timezone);
  const { current } = forecast;
  const roundTemp = (c: number) => Math.round(convertTemp(c, unit) * 10) / 10;
  const today = dailyItems[0];

  return {
    location: {
      name: location.name,
      region: location.region,
      country: location.country,
      latitude: Number(location.latitude.toFixed(4)),
      longitude: Number(location.longitude.toFixed(4)),
      timezone: forecast.timezone,
      localDate: date,
      localTime: time,
    },
    unit,
    temperatureUnitLabel: unit === 'F' ? '°F' : '°C',
    current: {
      temperature: roundTemp(current.temperature_2m),
      feelsLike: roundTemp(current.apparent_temperature),
      condition: getWeatherInfo(current.weather_code).label,
      isDay: current.is_day === 1,
      humidityPercent: Math.round(current.relative_humidity_2m),
      dewPoint: currentDewPointC !== null ? roundTemp(currentDewPointC) : null,
      windSpeedKmh: Math.round(current.wind_speed_10m),
      windDirection: formatWindDirection(current.wind_direction_10m),
      windDirectionDegrees: Math.round(current.wind_direction_10m),
      windGustsKmh: Math.round(current.wind_gusts_10m),
      pressureHpa: currentPressureHpa !== null ? Math.round(currentPressureHpa * 10) / 10 : null,
      cloudCoverPercent: Math.round(current.cloud_cover),
      visibility: formatVisibility(currentVisibilityMeters),
      currentUvIndex: currentUvIndex !== null ? Math.round(currentUvIndex * 10) / 10 : null,
      precipitationMm: Number(current.precipitation.toFixed(2)),
      rainMm: Number(current.rain.toFixed(2)),
      showersMm: Number(current.showers.toFixed(2)),
      snowfallCm: Number(current.snowfall.toFixed(2)),
    },
    todaySun: {
      sunrise: formatWallClockTime(today.sunriseIso),
      sunset: formatWallClockTime(today.sunsetIso),
      daylightDurationMinutes:
        today.daylightDurationSec !== null ? Math.round(today.daylightDurationSec / 60) : null,
      uvIndexMax: today.uvIndexMax !== null ? Math.round(today.uvIndexMax * 10) / 10 : null,
    },
    hourlyNext24Hours: hourlyItems.map((h) => ({
      time: h.timeIso.slice(11, 16),
      temp: roundTemp(h.temperatureC),
      condition: getWeatherInfo(h.weatherCode).label,
      humidityPercent: Math.round(h.humidity),
      precipProbabilityPercent: h.precipitationProbability !== null ? Math.round(h.precipitationProbability) : null,
      precipMm: Number(h.precipitationMm.toFixed(2)),
      windSpeedKmh: Math.round(h.windSpeedKmh),
      windGustsKmh: h.windGustsKmh !== null ? Math.round(h.windGustsKmh) : null,
      uvIndex: h.uvIndex !== null ? Math.round(h.uvIndex * 10) / 10 : null,
      cloudCoverPercent: h.cloudCover !== null ? Math.round(h.cloudCover) : null,
      visibility: formatVisibility(h.visibilityMeters),
      pressureHpa: h.pressureHpa !== null ? Math.round(h.pressureHpa) : null,
    })),
    sevenDayForecast: dailyItems.map((d) => ({
      day: d.dayName,
      date: d.shortDate,
      condition: getWeatherInfo(d.weatherCode).label,
      high: roundTemp(d.tempMaxC),
      low: roundTemp(d.tempMinC),
      precipProbabilityMaxPercent:
        d.precipitationProbabilityMax !== null ? Math.round(d.precipitationProbabilityMax) : null,
      precipSumMm: d.precipitationSumMm !== null ? Number(d.precipitationSumMm.toFixed(1)) : null,
      windMaxKmh: Math.round(d.windSpeedMaxKmh),
      windGustsMaxKmh: d.windGustsMaxKmh !== null ? Math.round(d.windGustsMaxKmh) : null,
      uvMax: d.uvIndexMax !== null ? Math.round(d.uvIndexMax * 10) / 10 : null,
      sunrise: formatWallClockTime(d.sunriseIso),
      sunset: formatWallClockTime(d.sunsetIso),
    })),
    seasonalIntelligence: seasonalResult ? buildSeasonalAiSummary(seasonalResult) : null,
  };
}

export async function requestWeatherAnalysis(
  weatherContext: WeatherAiContextPayload,
  signal?: AbortSignal
): Promise<WeatherAiAnalysis> {
  const res = await fetch('/api/weather-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'analyze', weatherContext }),
    signal,
  });

  const payload = (await res.json().catch(() => ({}))) as { analysis?: WeatherAiAnalysis; error?: string };
  if (!res.ok || !payload.analysis) {
    throw new Error(payload.error || `Unable to generate AI weather analysis (${res.status}).`);
  }
  return payload.analysis;
}

export async function askWeatherQuestion(
  weatherContext: WeatherAiContextPayload,
  question: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetch('/api/weather-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'ask', weatherContext, question, history }),
    signal,
  });

  const payload = (await res.json().catch(() => ({}))) as { answer?: string; error?: string };
  if (!res.ok || !payload.answer) {
    throw new Error(payload.error || `Unable to get an answer from Metro AI (${res.status}).`);
  }
  return payload.answer;
}
