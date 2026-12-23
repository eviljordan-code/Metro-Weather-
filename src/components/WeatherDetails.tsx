import {
  CloudRain,
  Compass,
  Droplets,
  Eye,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import {
  formatUvCategory,
  formatVisibility,
  formatWallClockTime,
  formatWindDirection,
} from '../utils/weatherCodes';
import type { DailyItem, WeatherForecastResponse } from '../types/weather';

interface WeatherDetailsProps {
  forecast: WeatherForecastResponse;
  today: DailyItem;
  currentVisibilityMeters: number | null;
}

interface DetailCardItem {
  label: string;
  value: string;
  subvalue?: string;
  icon: React.ReactNode;
}

export function WeatherDetails({ forecast, today, currentVisibilityMeters }: WeatherDetailsProps) {
  const { current } = forecast;
  const windDirLabel = formatWindDirection(current.wind_direction_10m);
  const visibilityFormatted = formatVisibility(currentVisibilityMeters);
  const rainChance = today.precipitationProbabilityMax;
  const uvMax = today.uvIndexMax;

  const precipitationNote =
    current.snowfall > 0
      ? `${current.snowfall.toFixed(1)} cm snow now`
      : current.precipitation > 0
        ? `${current.precipitation.toFixed(1)} mm now`
        : 'Dry right now';

  const items: DetailCardItem[] = [
    {
      label: 'Humidity',
      value: `${Math.round(current.relative_humidity_2m)}%`,
      subvalue: current.relative_humidity_2m >= 70 ? 'Humid air' : current.relative_humidity_2m <= 35 ? 'Dry air' : 'Comfortable',
      icon: <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
    },
    {
      label: 'Wind speed',
      value: `${Math.round(current.wind_speed_10m)} km/h`,
      subvalue: `Gusts ${Math.round(current.wind_gusts_10m)} km/h`,
      icon: <Wind className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
    },
    {
      label: 'Wind direction',
      value: windDirLabel,
      subvalue: `${Math.round(current.wind_direction_10m)}° bearing`,
      icon: (
        <Compass
          className="w-4 h-4 text-sky-600 dark:text-sky-400 transition-transform duration-300"
          style={{ transform: `rotate(${Math.round(current.wind_direction_10m)}deg)` }}
        />
      ),
    },
    {
      label: 'Visibility',
      value: visibilityFormatted ?? 'Unavailable',
      subvalue: visibilityFormatted
        ? (currentVisibilityMeters ?? 0) >= 10000
          ? 'Clear view'
          : (currentVisibilityMeters ?? 0) >= 4000
            ? 'Moderate'
            : 'Reduced'
        : 'Not reported',
      icon: <Eye className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
    },
    {
      label: 'UV index',
      value: uvMax !== null ? uvMax.toFixed(1) : 'Unavailable',
      subvalue: uvMax !== null ? `Max today · ${formatUvCategory(uvMax)}` : 'Not reported',
      icon: <Sun className="w-4 h-4 text-amber-500 dark:text-amber-400" />,
    },
    {
      label: 'Chance of rain',
      value: rainChance !== null ? `${Math.round(rainChance)}%` : 'Unavailable',
      subvalue: precipitationNote,
      icon: <CloudRain className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
    },
    {
      label: 'Sunrise',
      value: formatWallClockTime(today.sunriseIso),
      subvalue: 'Local time',
      icon: <Sunrise className="w-4 h-4 text-amber-500 dark:text-amber-400" />,
    },
    {
      label: 'Sunset',
      value: formatWallClockTime(today.sunsetIso),
      subvalue: 'Local time',
      icon: <Sunset className="w-4 h-4 text-orange-500 dark:text-orange-400" />,
    },
  ];

  return (
    <section aria-label="Weather details" className="w-full min-w-0 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {items.map((item) => (
        <article
          key={item.label}
          className="min-w-0 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-3.5 sm:p-5 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{item.label}</span>
            <span aria-hidden="true">{item.icon}</span>
          </div>
          <p className="mt-2.5 font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {item.value}
          </p>
          {item.subvalue && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {item.subvalue}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}
