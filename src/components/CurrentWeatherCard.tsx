import { MapPin } from 'lucide-react';
import { WeatherIcon } from './WeatherIcon';
import {
  formatLocalDateAndTime,
  formatTemp,
  getWeatherInfo,
  getWeatherMood,
  type WeatherMood,
} from '../utils/weatherCodes';
import type { SelectedLocation, TempUnit, WeatherForecastResponse } from '../types/weather';

interface CurrentWeatherCardProps {
  location: SelectedLocation;
  forecast: WeatherForecastResponse;
  unit: TempUnit;
  now: Date;
}

const MOOD_SURFACE: Record<WeatherMood, string> = {
  sunny:
    'from-sky-500 via-sky-600 to-blue-700 dark:from-sky-700 dark:via-blue-800 dark:to-slate-900 text-white',
  'clear-night':
    'from-slate-800 via-indigo-950 to-slate-950 dark:from-indigo-950 dark:via-slate-900 dark:to-slate-950 text-white',
  cloudy:
    'from-slate-600 via-slate-700 to-slate-800 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 text-white',
  rain:
    'from-sky-700 via-slate-700 to-slate-900 dark:from-sky-900 dark:via-slate-900 dark:to-slate-950 text-white',
  snow:
    'from-sky-600 via-slate-600 to-indigo-800 dark:from-slate-700 dark:via-sky-900 dark:to-slate-950 text-white',
  storm:
    'from-slate-800 via-slate-900 to-indigo-950 dark:from-slate-900 dark:via-slate-950 dark:to-black text-white',
  fog:
    'from-slate-500 via-slate-600 to-slate-700 dark:from-slate-700 dark:via-slate-800 dark:to-slate-900 text-white',
};

export function CurrentWeatherCard({ location, forecast, unit, now }: CurrentWeatherCardProps) {
  const { current, daily, timezone } = forecast;
  const isDay = current.is_day === 1;
  const weatherInfo = getWeatherInfo(current.weather_code);
  const mood = getWeatherMood(current.weather_code, isDay);
  const { date, time } = formatLocalDateAndTime(now, timezone);

  const todayMax = daily.temperature_2m_max[0];
  const todayMin = daily.temperature_2m_min[0];
  const locationSubline = [location.region, location.country]
    .filter((part): part is string => Boolean(part) && part !== location.name)
    .join(', ');

  return (
    <section
      aria-label="Current weather conditions"
      className={`w-full min-w-0 relative overflow-hidden rounded-2xl bg-gradient-to-br ${MOOD_SURFACE[mood]} p-5 sm:p-8 flex flex-col justify-between min-h-[296px] border border-white/10`}
    >
      {/* Top atmospheric light wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 w-72 h-72 rounded-full bg-sky-300/10 blur-3xl"
      />

      {/* Top row: Location + Local time */}
      <div className="relative flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-white/95">
            {location.isCurrentLocation && (
              <MapPin className="w-4 h-4 shrink-0 text-sky-200" aria-hidden="true" />
            )}
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight truncate">
              {location.name}
            </h1>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-white/80">
            {locationSubline && <span>{locationSubline}</span>}
            {locationSubline && <span aria-hidden="true">·</span>}
            <span>{date}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{time}</span>
          </div>
        </div>
        {location.isCurrentLocation && (
          <span className="text-xs font-medium text-sky-100/90 whitespace-nowrap shrink-0">
            Current location
          </span>
        )}
      </div>

      {/* Main temperature & icon */}
      <div className="relative mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <WeatherIcon code={current.weather_code} isDay={isDay} size={84} className="shrink-0 drop-shadow-md" />
          <div>
            <div className="flex items-start">
              <span className="font-display text-6xl sm:text-7xl font-semibold leading-none tracking-tight tabular-nums">
                {formatTemp(current.temperature_2m, unit, false)}
              </span>
              <span className="font-display text-2xl sm:text-3xl font-medium text-white/85 mt-1.5 ml-0.5">
                °{unit}
              </span>
            </div>
            <p className="mt-1.5 text-base sm:text-lg font-medium text-white/95">
              {weatherInfo.label}
            </p>
          </div>
        </div>

        {/* Feels like & Today's High/Low */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/90 sm:text-right border-t sm:border-t-0 border-white/15 pt-4 sm:pt-0">
          <div>
            <p className="text-xs text-white/70">Feels like</p>
            <p className="font-semibold text-base tabular-nums">
              {formatTemp(current.apparent_temperature, unit)}
            </p>
          </div>
          <div>
            <p className="text-xs text-white/70">High</p>
            <p className="font-semibold text-base tabular-nums">{formatTemp(todayMax, unit)}</p>
          </div>
          <div>
            <p className="text-xs text-white/70">Low</p>
            <p className="font-semibold text-base tabular-nums">{formatTemp(todayMin, unit)}</p>
          </div>
          <div>
            <p className="text-xs text-white/70">Cloud cover</p>
            <p className="font-semibold text-base tabular-nums">{Math.round(current.cloud_cover)}%</p>
          </div>
        </div>
      </div>
    </section>
  );
}
