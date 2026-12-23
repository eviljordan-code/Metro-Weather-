import { CloudRain, Umbrella } from 'lucide-react';
import { PrecipitationChart } from '../DetailedCharts';
import { Reveal } from '../Reveal';
import type { DailyItem, HourlyItem, WeatherForecastResponse } from '../../types/weather';

interface PrecipitationSectionProps {
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  dailyItems: DailyItem[];
}

export function PrecipitationSection({ forecast, hourlyItems, dailyItems }: PrecipitationSectionProps) {
  const { current } = forecast;
  const today = dailyItems[0];
  const currentMm = current.precipitation;
  const todayMaxProb = today.precipitationProbabilityMax;
  const todayTotalMm = today.precipitationSumMm;

  const peakHour = hourlyItems.reduce<HourlyItem | null>((best, item) => {
    if (!best) return item;
    const itemScore = item.precipitationMm * 10 + (item.precipitationProbability ?? 0) * 0.1;
    const bestScore = best.precipitationMm * 10 + (best.precipitationProbability ?? 0) * 0.1;
    return itemScore > bestScore ? item : best;
  }, null);

  const wetHours = hourlyItems.filter(
    (h) => h.precipitationMm >= 0.1 || (h.precipitationProbability ?? 0) >= 40
  );

  const total24hMm = hourlyItems.reduce((sum, h) => sum + h.precipitationMm, 0);
  const peakMm = Math.max(0, ...hourlyItems.map((h) => h.precipitationMm));

  const intensityLabel =
    peakMm >= 4
      ? 'Heavy'
      : peakMm >= 1
        ? 'Moderate'
        : total24hMm >= 0.2 || currentMm > 0
          ? 'Light'
          : 'None expected';

  const rainLikely = (todayMaxProb ?? 0) >= 40 || total24hMm >= 0.3 || currentMm > 0;
  const umbrellaAdvice =
    (todayMaxProb ?? 0) >= 60 || total24hMm >= 2 || currentMm >= 0.5
      ? 'Carry an umbrella or waterproof jacket today — rain is likely enough to affect outdoor plans.'
      : (todayMaxProb ?? 0) >= 30 || total24hMm >= 0.2
        ? 'Keeping a compact umbrella handy is a sensible precaution in case passing showers develop.'
        : 'An umbrella is unlikely to be needed based on the current forecast.';

  const chartItems = hourlyItems.map((h) => ({
    label: h.label,
    amountMm: h.precipitationMm,
    probability: h.precipitationProbability,
  }));

  const likelyWindowText =
    wetHours.length > 0
      ? `Highest likelihood around ${peakHour?.label ?? wetHours[0].label}${
          wetHours.length > 1 ? ` (${wetHours.length} elevated hours in the next 24h)` : ''
        }.`
      : 'No concentrated rainfall window stands out in the next 24 hours.';

  return (
    <section id="rain" className="scroll-mt-8" aria-labelledby="rain-heading">
      <Reveal variant="fade-up">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 shrink-0">
                <CloudRain className="w-5 h-5" />
              </span>
              <div>
                <h2 id="rain-heading" className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Rain and Precipitation
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {intensityLabel} · Probability and rainfall amount tracked separately
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-2 sm:text-right">
              <span className="font-display text-4xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {todayMaxProb !== null ? `${Math.round(todayMaxProb)}%` : '—'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">max chance</span>
            </div>
          </div>

          {/* Core Metrics */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Current precipitation</p>
              <p className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {currentMm.toFixed(1)} mm
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Expected today (total)</p>
              <p className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {todayTotalMm !== null ? `${todayTotalMm.toFixed(1)} mm` : 'Unavailable'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Next 24h volume</p>
              <p className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {total24hMm.toFixed(1)} mm
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Peak intensity</p>
              <p className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                {intensityLabel}
              </p>
            </div>
          </div>

          {/* Chart + Explanations */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              <PrecipitationChart items={chartItems} />

              {/* 7-Day rain probability strip */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                  7-day daily rain probability &amp; expected volume
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 text-center">
                  {dailyItems.map((day) => {
                    const prob = day.precipitationProbabilityMax;
                    return (
                      <div
                        key={day.dateIso}
                        className="rounded-lg bg-slate-50 dark:bg-slate-800/50 py-2 px-1"
                      >
                        <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                          {day.isToday ? 'Today' : day.dayName.slice(0, 3)}
                        </p>
                        <p
                          className={`mt-1 text-xs font-semibold tabular-nums ${
                            (prob ?? 0) >= 40
                              ? 'text-sky-600 dark:text-sky-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {prob !== null ? `${Math.round(prob)}%` : '—'}
                        </p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {day.precipitationSumMm !== null ? `${day.precipitationSumMm.toFixed(1)}mm` : '—'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {rainLikely ? 'Rain is possible today' : 'Mostly dry outlook'}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {likelyWindowText} Precipitation probability reflects the chance of measurable rain occurring, while millimeter totals estimate how much rain may accumulate.
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 p-4">
                <Umbrella className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Umbrella &amp; outdoor guidance
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {umbrellaAdvice}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
