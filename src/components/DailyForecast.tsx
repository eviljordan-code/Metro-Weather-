import { Droplets } from 'lucide-react';
import { WeatherIcon } from './WeatherIcon';
import { convertTemp, formatTemp, getWeatherInfo } from '../utils/weatherCodes';
import type { DailyItem, TempUnit } from '../types/weather';

interface DailyForecastProps {
  days: DailyItem[];
  unit: TempUnit;
}

export function DailyForecast({ days, unit }: DailyForecastProps) {
  if (days.length === 0) return null;

  const weekMinC = Math.min(...days.map((d) => d.tempMinC));
  const weekMaxC = Math.max(...days.map((d) => d.tempMaxC));
  const spanC = Math.max(1, weekMaxC - weekMinC);

  return (
    <section
      aria-label="Seven-day weather forecast"
      className="w-full min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-6"
    >
      <div className="mb-3">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          7-Day Forecast
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Daily highs, lows, and chance of rain
        </p>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {days.map((day) => {
          const info = getWeatherInfo(day.weatherCode);
          const leftPct = ((day.tempMinC - weekMinC) / spanC) * 100;
          const widthPct = Math.max(6, ((day.tempMaxC - day.tempMinC) / spanC) * 100);
          const rainProb = day.precipitationProbabilityMax;

          return (
            <div
              key={day.dateIso}
              className="py-3 sm:py-3.5 grid grid-cols-[minmax(0,1fr)_30px_38px_minmax(96px,1.45fr)] sm:grid-cols-[minmax(110px,1.2fr)_44px_minmax(130px,1.5fr)_minmax(64px,0.7fr)_minmax(150px,2fr)] items-center gap-2 sm:gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition-colors min-w-0"
            >
              {/* Day name + date */}
              <div className="min-w-0">
                <p
                  className={`text-sm font-semibold truncate ${
                    day.isToday
                      ? 'text-sky-700 dark:text-sky-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {day.dayName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{day.shortDate}</p>
              </div>

              {/* Weather icon */}
              <div className="flex items-center justify-center">
                <WeatherIcon code={day.weatherCode} isDay={true} size={32} />
              </div>

              {/* Condition label (hidden on very small screens) */}
              <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-300 truncate">
                {info.label}
              </p>

              {/* Rain probability */}
              <div
                className={`flex items-center gap-1 text-xs tabular-nums ${
                  (rainProb ?? 0) >= 30
                    ? 'text-sky-600 dark:text-sky-400 font-semibold'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
                title="Maximum chance of precipitation"
              >
                <Droplets className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{rainProb !== null ? `${Math.round(rainProb)}%` : '—'}</span>
              </div>

              {/* Min - proportional bar - Max */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                <span className="w-7 sm:w-9 text-right text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {formatTemp(day.tempMinC, unit)}
                </span>
                <div
                  className="relative flex-1 min-w-[24px] h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
                  aria-label={`Temperature range from ${Math.round(convertTemp(day.tempMinC, unit))} to ${Math.round(convertTemp(day.tempMaxC, unit))} degrees ${unit}`}
                >
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 via-sky-500 to-amber-400 dark:from-sky-500 dark:via-cyan-400 dark:to-amber-400"
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.min(100 - leftPct, widthPct)}%`,
                    }}
                  />
                </div>
                <span className="w-7 sm:w-9 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                  {formatTemp(day.tempMaxC, unit)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
