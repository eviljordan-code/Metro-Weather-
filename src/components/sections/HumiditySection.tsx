import { Droplets } from 'lucide-react';
import { AreaLineChart } from '../DetailedCharts';
import { Reveal } from '../Reveal';
import { formatTemp } from '../../utils/weatherCodes';
import type { HourlyItem, TempUnit, WeatherForecastResponse } from '../../types/weather';

interface HumiditySectionProps {
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  currentDewPointC: number | null;
  unit: TempUnit;
}

export function HumiditySection({ forecast, hourlyItems, currentDewPointC, unit }: HumiditySectionProps) {
  const { current } = forecast;
  const humidity = Math.round(current.relative_humidity_2m);
  const tempC = current.temperature_2m;

  const humidityValues = hourlyItems.map((h) => Math.round(h.humidity));
  const minH = Math.min(...humidityValues);
  const maxH = Math.max(...humidityValues);
  const avgH = Math.round(humidityValues.reduce((sum, v) => sum + v, 0) / Math.max(1, humidityValues.length));

  const endH = humidityValues[Math.min(6, humidityValues.length - 1)] ?? humidity;
  const trendLabel = endH - humidity >= 6 ? 'Rising' : humidity - endH >= 6 ? 'Falling' : 'Steady';

  const status =
    humidity < 30
      ? {
          level: 'Dry air',
          meaning: 'The air holds relatively little moisture, so sweat evaporates quickly and skin or throats can feel dry.',
          thermalEffect:
            tempC >= 24
              ? 'Warm temperatures may feel slightly less oppressive than they would in humid air.'
              : 'Cool air can feel crisp and brisk outdoors.',
          discomfort: 'Low mugginess risk, though extended outdoor exposure may cause dry skin or lips.',
          suggestions: [
            'Drink water regularly even if you do not feel heavily warm.',
            'Consider lip balm or moisturizer if spending hours outdoors.',
            'A light indoor humidifier can help if indoor air feels parched.',
          ],
        }
      : humidity <= 60
        ? {
            level: 'Comfortable',
            meaning: 'Moisture levels sit within the balanced range most people find pleasant for daily activity.',
            thermalEffect: 'Your body regulates temperature efficiently, so perceived warmth closely tracks the actual thermometer reading.',
            discomfort: 'Minimal humidity-related discomfort expected right now.',
            suggestions: [
              'Ideal moisture level for walking, cycling, or airing out living spaces.',
              'Dress primarily for temperature and wind rather than mugginess.',
              'Keep an eye on the hourly curve if humidity rises toward evening.',
            ],
          }
        : humidity <= 75
          ? {
              level: 'Moderately humid',
              meaning: 'The air carries noticeable moisture. Surfaces dry more slowly and outdoor air can feel slightly heavy.',
              thermalEffect:
                tempC >= 22
                  ? 'Warm air can feel warmer and stickier than the raw temperature suggests because sweat evaporates more slowly.'
                  : 'Cooler air at this humidity can feel damp and slightly chillier against exposed skin.',
              discomfort: 'Mild mugginess is possible during brisk outdoor exertion or in poorly ventilated rooms.',
              suggestions: [
                tempC >= 22
                  ? 'Choose breathable fabrics like cotton or lightweight athletic wear.'
                  : 'A breathable outer layer helps block the damp chill.',
                'Increase airflow indoors with fans or cross-ventilation.',
                'Allow extra time for outdoor laundry or damp gear to dry.',
              ],
            }
          : {
              level: 'Humid',
              meaning: 'Moisture is high and close to saturation, often linked with low clouds, mist, fog, or recent/upcoming rain.',
              thermalEffect:
                tempC >= 21
                  ? 'Heat feels noticeably amplified because the air slows down your body’s natural evaporative cooling.'
                  : 'Cool air feels noticeably clammy or raw, especially when moving through shade or breeze.',
              discomfort: 'High likelihood of feeling sticky, stuffy, or damp during outdoor activity.',
              suggestions: [
                'Hydrate consistently and take shaded or cooled breaks during activity.',
                'Avoid sealed, heavy synthetic layers that trap moisture.',
                'Expect possible condensation on glass or morning dew on outdoor surfaces.',
              ],
            };

  const chartPoints = hourlyItems.map((h) => ({
    label: h.label,
    value: Math.round(h.humidity),
    secondaryLabel: `${formatTemp(h.temperatureC, unit)}`,
  }));

  return (
    <section id="humidity" className="scroll-mt-8" aria-labelledby="humidity-heading">
      <Reveal variant="fade-up">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-7">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 shrink-0">
                <Droplets className="w-5 h-5" />
              </span>
              <div>
                <h2 id="humidity-heading" className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Humidity Analysis
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {status.level} · {trendLabel} over the next 6 hours
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-2 sm:text-right">
              <span className="font-display text-4xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {humidity}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">relative</span>
            </div>
          </div>

          {/* Summary Metrics + Chart */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              <AreaLineChart
                points={chartPoints}
                strokeColor="#0284C7"
                fillColor="#0284C7"
                unitLabel="%"
                minOverride={0}
                maxOverride={100}
                ariaLabel="Hourly relative humidity percentage for the next 24 hours"
              />

              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">24h range</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {minH}% – {maxH}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">24h average</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {avgH}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Dew point</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {currentDewPointC !== null ? `${formatTemp(currentDewPointC, unit)}${unit}` : 'Unavailable'}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  What {humidity}% humidity means
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {status.meaning}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  How it affects how the weather feels
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {status.thermalEffect} {status.discomfort}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Practical suggestions
                </h3>
                <ul className="mt-1.5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {status.suggestions.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span className="mt-2 w-1 h-1 rounded-full bg-sky-500 shrink-0" aria-hidden="true" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
