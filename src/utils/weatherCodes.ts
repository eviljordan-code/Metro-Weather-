import type { DailyItem, HourlyItem, TempUnit, WeatherForecastResponse } from '../types/weather';

export type WeatherIconKind =
  | 'clear'
  | 'mainly-clear'
  | 'partly-cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy-rain'
  | 'snow'
  | 'thunderstorm';

export type WeatherMood = 'sunny' | 'clear-night' | 'cloudy' | 'rain' | 'snow' | 'storm' | 'fog';

export interface WeatherCodeInfo {
  label: string;
  icon: WeatherIconKind;
  moodDay: WeatherMood;
  moodNight: WeatherMood;
}

const WMO_CODES: Record<number, WeatherCodeInfo> = {
  0: { label: 'Clear sky', icon: 'clear', moodDay: 'sunny', moodNight: 'clear-night' },
  1: { label: 'Mainly clear', icon: 'mainly-clear', moodDay: 'sunny', moodNight: 'clear-night' },
  2: { label: 'Partly cloudy', icon: 'partly-cloudy', moodDay: 'cloudy', moodNight: 'clear-night' },
  3: { label: 'Overcast', icon: 'overcast', moodDay: 'cloudy', moodNight: 'cloudy' },
  45: { label: 'Fog', icon: 'fog', moodDay: 'fog', moodNight: 'fog' },
  48: { label: 'Depositing rime fog', icon: 'fog', moodDay: 'fog', moodNight: 'fog' },
  51: { label: 'Light drizzle', icon: 'drizzle', moodDay: 'rain', moodNight: 'rain' },
  53: { label: 'Moderate drizzle', icon: 'drizzle', moodDay: 'rain', moodNight: 'rain' },
  55: { label: 'Dense drizzle', icon: 'drizzle', moodDay: 'rain', moodNight: 'rain' },
  56: { label: 'Freezing drizzle', icon: 'drizzle', moodDay: 'snow', moodNight: 'snow' },
  57: { label: 'Heavy freezing drizzle', icon: 'drizzle', moodDay: 'snow', moodNight: 'snow' },
  61: { label: 'Light rain', icon: 'rain', moodDay: 'rain', moodNight: 'rain' },
  63: { label: 'Moderate rain', icon: 'rain', moodDay: 'rain', moodNight: 'rain' },
  65: { label: 'Heavy rain', icon: 'heavy-rain', moodDay: 'rain', moodNight: 'rain' },
  66: { label: 'Light freezing rain', icon: 'rain', moodDay: 'snow', moodNight: 'snow' },
  67: { label: 'Heavy freezing rain', icon: 'heavy-rain', moodDay: 'snow', moodNight: 'snow' },
  71: { label: 'Light snow', icon: 'snow', moodDay: 'snow', moodNight: 'snow' },
  73: { label: 'Moderate snow', icon: 'snow', moodDay: 'snow', moodNight: 'snow' },
  75: { label: 'Heavy snow', icon: 'snow', moodDay: 'snow', moodNight: 'snow' },
  77: { label: 'Snow grains', icon: 'snow', moodDay: 'snow', moodNight: 'snow' },
  80: { label: 'Light rain showers', icon: 'rain', moodDay: 'rain', moodNight: 'rain' },
  81: { label: 'Moderate rain showers', icon: 'rain', moodDay: 'rain', moodNight: 'rain' },
  82: { label: 'Heavy rain showers', icon: 'heavy-rain', moodDay: 'rain', moodNight: 'rain' },
  85: { label: 'Light snow showers', icon: 'snow', moodDay: 'snow', moodNight: 'snow' },
  86: { label: 'Heavy snow showers', icon: 'snow', moodDay: 'snow', moodNight: 'snow' },
  95: { label: 'Thunderstorm', icon: 'thunderstorm', moodDay: 'storm', moodNight: 'storm' },
  96: { label: 'Thunderstorm with hail', icon: 'thunderstorm', moodDay: 'storm', moodNight: 'storm' },
  99: { label: 'Severe thunderstorm', icon: 'thunderstorm', moodDay: 'storm', moodNight: 'storm' },
};

export function getWeatherInfo(code: number): WeatherCodeInfo {
  return (
    WMO_CODES[code] ?? {
      label: 'Variable conditions',
      icon: 'partly-cloudy',
      moodDay: 'cloudy',
      moodNight: 'cloudy',
    }
  );
}

export function getWeatherMood(code: number, isDay: boolean): WeatherMood {
  const info = getWeatherInfo(code);
  return isDay ? info.moodDay : info.moodNight;
}

export function convertTemp(celsius: number, unit: TempUnit): number {
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
}

export function formatTemp(celsius: number, unit: TempUnit, includeSymbol = true): string {
  const rounded = Math.round(convertTemp(celsius, unit));
  return includeSymbol ? `${rounded}°` : `${rounded}`;
}

export function formatWindDirection(degrees: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const normalized = ((degrees % 360) + 360) % 360;
  return dirs[Math.round(normalized / 22.5) % 16];
}

export function formatUvCategory(uv: number | null): string {
  if (uv === null || !Number.isFinite(uv)) return 'Unavailable';
  const rounded = Math.round(uv);
  if (rounded <= 2) return 'Low';
  if (rounded <= 5) return 'Moderate';
  if (rounded <= 7) return 'High';
  if (rounded <= 10) return 'Very High';
  return 'Extreme';
}

export function formatVisibility(meters: number | null | undefined): string | null {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return null;
  if (meters >= 1000) {
    const km = meters / 1000;
    return `${km >= 10 ? Math.round(km) : km.toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
}

export function formatDurationMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function parseWallClockMinutes(isoLocal: string): number | null {
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function getLocalNowMinutes(now: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    return (h === 24 ? 0 : h) * 60 + m;
  } catch {
    return now.getHours() * 60 + now.getMinutes();
  }
}

/**
 * Formats an Open-Meteo local wall-clock ISO string like "2026-05-12T06:42"
 * into "6:42 AM" without shifting by the viewer's browser timezone.
 */
export function formatWallClockTime(isoLocal: string): string {
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoLocal;
  const hour24 = Number(match[1]);
  const minute = match[2];
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${period}`;
}

export function formatHourLabel(isoLocal: string): string {
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoLocal;
  const hour24 = Number(match[1]);
  if (hour24 === 0) return '12 AM';
  if (hour24 === 12) return '12 PM';
  return hour24 > 12 ? `${hour24 - 12} PM` : `${hour24} AM`;
}

export function formatLocalDateAndTime(now: Date, timeZone: string): { date: string; time: string } {
  try {
    const date = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(now);
    const time = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(now);
    return { date, time };
  } catch {
    return {
      date: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
      time: now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    };
  }
}

function getCurrentLocalHourKey(timeZone: string, fallbackIso: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const map: Record<string, string> = {};
    for (const part of parts) {
      map[part.type] = part.value;
    }
    const hour = map.hour === '24' ? '00' : map.hour;
    if (map.year && map.month && map.day && hour) {
      return `${map.year}-${map.month}-${map.day}T${hour}`;
    }
  } catch {
    // Fallback to Open-Meteo current.time prefix
  }
  return fallbackIso.slice(0, 13);
}

export function buildHourlyForecast(data: WeatherForecastResponse): {
  items: HourlyItem[];
  currentVisibilityMeters: number | null;
  currentUvIndex: number | null;
  currentPressureHpa: number | null;
  currentDewPointC: number | null;
} {
  const { hourly, current, timezone } = data;
  const currentHourPrefix = getCurrentLocalHourKey(timezone, current.time);

  let startIndex = hourly.time.findIndex((t) => t.slice(0, 13) === currentHourPrefix);
  if (startIndex < 0) {
    startIndex = hourly.time.findIndex((t) => t >= current.time.slice(0, 13));
  }
  if (startIndex < 0) {
    startIndex = 0;
  }

  const currentVisibility =
    hourly.visibility && startIndex < hourly.visibility.length ? hourly.visibility[startIndex] ?? null : null;
  const currentUvIndex =
    hourly.uv_index && startIndex < hourly.uv_index.length ? hourly.uv_index[startIndex] ?? null : null;
  const currentPressureHpa =
    typeof current.pressure_msl === 'number'
      ? current.pressure_msl
      : hourly.pressure_msl && startIndex < hourly.pressure_msl.length
        ? hourly.pressure_msl[startIndex] ?? null
        : null;
  const currentDewPointC =
    typeof current.dew_point_2m === 'number'
      ? current.dew_point_2m
      : hourly.dew_point_2m && startIndex < hourly.dew_point_2m.length
        ? hourly.dew_point_2m[startIndex] ?? null
        : null;

  const sliceEnd = Math.min(startIndex + 24, hourly.time.length);
  const items: HourlyItem[] = [];

  for (let i = startIndex; i < sliceEnd; i++) {
    const timeIso = hourly.time[i];
    items.push({
      timeIso,
      label: i === startIndex ? 'Now' : formatHourLabel(timeIso),
      isNow: i === startIndex,
      temperatureC: hourly.temperature_2m[i],
      humidity: hourly.relative_humidity_2m[i],
      precipitationProbability: hourly.precipitation_probability?.[i] ?? null,
      precipitationMm: hourly.precipitation?.[i] ?? 0,
      weatherCode: hourly.weather_code[i],
      windSpeedKmh: hourly.wind_speed_10m[i],
      windDirectionDeg: hourly.wind_direction_10m?.[i] ?? null,
      windGustsKmh: hourly.wind_gusts_10m?.[i] ?? null,
      isDay: hourly.is_day[i] === 1,
      visibilityMeters: hourly.visibility?.[i] ?? null,
      uvIndex: hourly.uv_index?.[i] ?? null,
      dewPointC: hourly.dew_point_2m?.[i] ?? null,
      pressureHpa: hourly.pressure_msl?.[i] ?? null,
      cloudCover: hourly.cloud_cover?.[i] ?? null,
    });
  }

  return {
    items,
    currentVisibilityMeters: currentVisibility,
    currentUvIndex,
    currentPressureHpa,
    currentDewPointC,
  };
}

export function buildDailyForecast(data: WeatherForecastResponse): DailyItem[] {
  const { daily } = data;
  const weekdayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });
  const shortDateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

  return daily.time.map((dateIso, idx) => {
    const [year, month, day] = dateIso.split('-').map(Number);
    const utcDate = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
    return {
      dateIso,
      dayName: idx === 0 ? 'Today' : weekdayFormatter.format(utcDate),
      shortDate: shortDateFormatter.format(utcDate),
      isToday: idx === 0,
      weatherCode: daily.weather_code[idx],
      tempMaxC: daily.temperature_2m_max[idx],
      tempMinC: daily.temperature_2m_min[idx],
      sunriseIso: daily.sunrise[idx],
      sunsetIso: daily.sunset[idx],
      daylightDurationSec: daily.daylight_duration?.[idx] ?? null,
      uvIndexMax: daily.uv_index_max?.[idx] ?? null,
      precipitationProbabilityMax: daily.precipitation_probability_max?.[idx] ?? null,
      precipitationSumMm: daily.precipitation_sum?.[idx] ?? null,
      windSpeedMaxKmh: daily.wind_speed_10m_max[idx],
      windGustsMaxKmh: daily.wind_gusts_10m_max?.[idx] ?? null,
    };
  });
}

export function formatCoordinates(lat: number, lng: number): string {
  const latLabel = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lngLabel = `${Math.abs(lng).toFixed(2)}° ${lng >= 0 ? 'E' : 'W'}`;
  return `${latLabel}, ${lngLabel}`;
}
