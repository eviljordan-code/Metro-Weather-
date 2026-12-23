import { Sunrise, Sunset } from 'lucide-react';
import { DaylightArcChart } from '../DetailedCharts';
import { Reveal } from '../Reveal';
import {
  formatDurationMinutes,
  formatUvCategory,
  formatWallClockTime,
  getLocalNowMinutes,
  parseWallClockMinutes,
} from '../../utils/weatherCodes';
import type { DailyItem, WeatherForecastResponse } from '../../types/weather';

interface SunTimesSectionProps {
  forecast: WeatherForecastResponse;
  today: DailyItem;
  tomorrow?: DailyItem;
  currentUvIndex: number | null;
  now: Date;
}

export function SunTimesSection({
  forecast,
  today,
  tomorrow,
  currentUvIndex,
  now,
}: SunTimesSectionProps) {
  const sunriseMins = parseWallClockMinutes(today.sunriseIso) ?? 360;
  const sunsetMins = parseWallClockMinutes(today.sunsetIso) ?? 1080;
  const nowMins = getLocalNowMinutes(now, forecast.timezone);

  const durationMins =
    today.daylightDurationSec !== null
      ? today.daylightDurationSec / 60
      : Math.max(0, sunsetMins - sunriseMins);

  const isBeforeSunrise = nowMins < sunriseMins;
  const isAfterSunset = nowMins > sunsetMins;
  const isDay = !isBeforeSunrise && !isAfterSunset;

  const progress = durationMins > 0 ? (nowMins - sunriseMins) / Math.max(1, sunsetMins - sunriseMins) : 0;

  const remainingLabel = isDay
    ? `${formatDurationMinutes(sunsetMins - nowMins)} remaining`
    : isBeforeSunrise
      ? `Sunrise in ${formatDurationMinutes(sunriseMins - nowMins)}`
      : tomorrow
        ? `Next sunrise ${formatWallClockTime(tomorrow.sunriseIso)}`
        : 'After sunset';

  const explanation = isDay
    ? `Daylight lasts about ${formatDurationMinutes(durationMins)} today. With the sun currently above the horizon, you have roughly ${formatDurationMinutes(sunsetMins - nowMins)} before sunset at ${formatWallClockTime(today.sunsetIso)}.`
    : isBeforeSunrise
      ? `It is currently before sunrise. The sun will rise at ${formatWallClockTime(today.sunriseIso)} local time, bringing about ${formatDurationMinutes(durationMins)} of daylight today.`
      : `The sun set at ${formatWallClockTime(today.sunsetIso)} local time after ${formatDurationMinutes(durationMins)} of daylight${
          tomorrow ? `. Tomorrow’s sunrise is scheduled for ${formatWallClockTime(tomorrow.sunriseIso)}.` : '.'
        }`;

  return (
    <section id="sun-times" className="scroll-mt-8" aria-labelledby="sun-times-heading">
      <Reveal variant="fade-up">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 shrink-0">
                <Sunrise className="w-5 h-5" />
              </span>
              <div>
                <h2 id="sun-times-heading" className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Sunrise and Sunset
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Local timezone ({forecast.timezone_abbreviation}) · {remainingLabel}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatDurationMinutes(durationMins)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">daylight duration</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <DaylightArcChart
                sunriseLabel={formatWallClockTime(today.sunriseIso)}
                sunsetLabel={formatWallClockTime(today.sunsetIso)}
                progress={progress}
                isDay={isDay}
              />
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Sunrise className="w-3.5 h-3.5 text-amber-500" /> Sunrise
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatWallClockTime(today.sunriseIso)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Sunset className="w-3.5 h-3.5 text-orange-500" /> Sunset
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatWallClockTime(today.sunsetIso)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Remaining</p>
                  <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {isDay ? formatDurationMinutes(sunsetMins - nowMins) : '0m'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Peak UV</p>
                  <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {today.uvIndexMax !== null
                      ? `${today.uvIndexMax.toFixed(1)} ${formatUvCategory(today.uvIndexMax)}`
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80">
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {explanation}
                </p>
                {currentUvIndex !== null && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Current UV reading: {currentUvIndex.toFixed(1)} ({formatUvCategory(currentUvIndex)}).
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
