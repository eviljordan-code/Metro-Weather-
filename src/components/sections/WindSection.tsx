import { Wind } from 'lucide-react';
import { AreaLineChart, CompassDial } from '../DetailedCharts';
import { Reveal } from '../Reveal';
import { formatWindDirection } from '../../utils/weatherCodes';
import type { DailyItem, HourlyItem, WeatherForecastResponse } from '../../types/weather';

interface WindSectionProps {
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  today: DailyItem;
}

export function WindSection({ forecast, hourlyItems, today }: WindSectionProps) {
  const { current } = forecast;
  const speed = Math.round(current.wind_speed_10m);
  const gusts = Math.round(current.wind_gusts_10m);
  const directionDeg = current.wind_direction_10m;
  const directionLabel = formatWindDirection(directionDeg);
  const maxDailySpeed = Math.round(today.windSpeedMaxKmh);
  const hourlyMaxGust = Math.max(
    gusts,
    ...hourlyItems.map((h) => (h.windGustsKmh !== null ? Math.round(h.windGustsKmh) : 0))
  );

  const windProfile =
    speed < 12
      ? {
          label: 'Calm to light breeze',
          caution: false,
          activityImpact:
            'Excellent conditions for walking, running, cycling, and most outdoor plans with minimal wind resistance.',
          gustNote:
            gusts >= 22
              ? `Occasional gusts up to ${gusts} km/h may briefly rustle trees or shift lightweight items.`
              : 'Gusts remain gentle and should not disrupt outdoor comfort.',
        }
      : speed < 29
        ? {
            label: 'Moderate breeze',
            caution: false,
            activityImpact:
              'Noticeable airflow that feels refreshing in warm weather. Cyclists may notice steady headwinds or crosswinds depending on direction.',
            gustNote:
              gusts >= 40
                ? `Stronger gusts reaching ${gusts} km/h could shake umbrellas or make open outdoor dining less comfortable.`
                : 'Gusts stay manageable for most everyday activities.',
          }
        : speed < 49
          ? {
              label: 'Fresh to strong wind',
              caution: true,
              activityImpact:
                'Walking into the wind feels demanding, umbrellas can invert, and loose outdoor objects may move.',
              gustNote: `Peak gusts around ${Math.max(gusts, hourlyMaxGust)} km/h call for caution during cycling, boating, or high-profile driving.`,
            }
          : {
              label: 'Very strong wind',
              caution: true,
              activityImpact:
                'Challenging outdoor conditions. Consider rescheduling exposed activities and securing loose patio or balcony items.',
              gustNote: `Expect potentially hazardous gusts up to ${Math.max(gusts, hourlyMaxGust)} km/h. Use extra caution when traveling.`,
            };

  const chartPoints = hourlyItems.map((h) => ({
    label: h.label,
    value: Math.round(h.windSpeedKmh),
    secondaryLabel: h.windGustsKmh !== null ? `Gusts ${Math.round(h.windGustsKmh)} km/h` : undefined,
  }));

  return (
    <section id="wind" className="scroll-mt-8" aria-labelledby="wind-heading">
      <Reveal variant="fade-up">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-7">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 shrink-0">
                <Wind className="w-5 h-5" />
              </span>
              <div>
                <h2 id="wind-heading" className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Wind Analysis
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {windProfile.label} · From {directionLabel} ({Math.round(directionDeg)}°)
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-2 sm:text-right">
              <span className="font-display text-4xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {speed}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400">km/h</span>
            </div>
          </div>

          {/* Content Grid */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-4 flex flex-col items-center">
              <CompassDial
                directionDeg={directionDeg}
                directionLabel={directionLabel}
                speedKmh={speed}
              />
              <div className="mt-4 w-full grid grid-cols-3 gap-2 text-center pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Current gusts</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {gusts} km/h
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Today max</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {maxDailySpeed} km/h
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">24h peak gust</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {hourlyMaxGust} km/h
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <AreaLineChart
                points={chartPoints}
                strokeColor="#0EA5E9"
                fillColor="#0EA5E9"
                unitLabel=" km/h"
                minOverride={0}
                ariaLabel="Hourly wind speed forecast for the next 24 hours"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Outdoor activity impact
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {windProfile.activityImpact}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Gusts &amp; caution
                  </h3>
                  <p
                    className={`mt-1 text-sm leading-relaxed ${
                      windProfile.caution
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {windProfile.gustNote}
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
