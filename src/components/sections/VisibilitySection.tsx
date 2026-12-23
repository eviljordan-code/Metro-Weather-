import { Eye } from 'lucide-react';
import { AreaLineChart } from '../DetailedCharts';
import { Reveal } from '../Reveal';
import { formatVisibility, getWeatherInfo } from '../../utils/weatherCodes';
import type { HourlyItem, WeatherForecastResponse } from '../../types/weather';

interface VisibilitySectionProps {
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  currentVisibilityMeters: number | null;
}

export function VisibilitySection({
  forecast,
  hourlyItems,
  currentVisibilityMeters,
}: VisibilitySectionProps) {
  const { current } = forecast;
  const condition = getWeatherInfo(current.weather_code);
  const formatted = formatVisibility(currentVisibilityMeters);

  const validPoints = hourlyItems
    .filter((h): h is HourlyItem & { visibilityMeters: number } => h.visibilityMeters !== null && Number.isFinite(h.visibilityMeters))
    .map((h) => ({
      label: h.label,
      value: Number((h.visibilityMeters / 1000).toFixed(1)),
      secondaryLabel: getWeatherInfo(h.weatherCode).label,
    }));

  const isFoggy = current.weather_code === 45 || current.weather_code === 48;
  const isPrecip = current.precipitation > 0 || current.snowfall > 0;

  const assessment = (() => {
    if (currentVisibilityMeters === null) {
      return {
        label: 'Unavailable',
        summary: 'Visibility measurements were not provided by the forecast feed for this location.',
        driving: 'Check local road observations if traveling through fog, mist, or heavy precipitation.',
      };
    }
    if (currentVisibilityMeters >= 10000) {
      return {
        label: 'Clear',
        summary: 'Long-range visibility is unobstructed. Distant landmarks and road signs should appear crisp.',
        driving: isPrecip
          ? 'Distance visibility remains good, though wet pavement can still affect braking distances.'
          : 'Normal driving and outdoor sightseeing conditions with clear sightlines.',
      };
    }
    if (currentVisibilityMeters >= 4000) {
      return {
        label: 'Moderate',
        summary: `Visibility is slightly reduced to ${formatted}. Haze, light rain, or low cloud moisture may soften distant horizons.`,
        driving: 'Generally safe for driving; remain alert for patches of heavier mist or glare at dusk.',
      };
    }
    if (currentVisibilityMeters >= 1000) {
      return {
        label: 'Poor',
        summary: `Visibility is noticeably limited to ${formatted}${isFoggy ? ' due to foggy conditions' : isPrecip ? ' during active precipitation' : ''}.`,
        driving: 'Use low-beam headlights, slow down, and leave extra following distance on roads and bike paths.',
      };
    }
    return {
      label: 'Very poor',
      summary: `Dense obstruction reduces sightlines to ${formatted}. Outdoor navigation is significantly impaired.`,
      driving: 'Avoid unnecessary high-speed travel and rely on fog lights where appropriate.',
    };
  })();

  const minVisKm = validPoints.length > 0 ? Math.min(...validPoints.map((p) => p.value)) : null;

  return (
    <section id="visibility" className="scroll-mt-8" aria-labelledby="visibility-heading">
      <Reveal variant="fade-up">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 shrink-0">
                <Eye className="w-5 h-5" />
              </span>
              <div>
                <h2 id="visibility-heading" className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Visibility Report
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {assessment.label} · Current sky: {condition.label}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="font-display text-4xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatted ?? '—'}
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              {validPoints.length > 1 ? (
                <AreaLineChart
                  points={validPoints}
                  strokeColor="#64748B"
                  fillColor="#64748B"
                  unitLabel=" km"
                  minOverride={0}
                  valueFormatter={(v) => `${v.toFixed(1)} km`}
                  ariaLabel="Hourly visibility forecast in kilometers for the next 24 hours"
                />
              ) : (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 p-6 text-sm text-slate-600 dark:text-slate-300">
                  Hourly visibility measurements are unavailable for this location. No values have been estimated.
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Visibility interpretation
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {assessment.summary}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Driving &amp; outdoor effects
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {assessment.driving}
                </p>
              </div>

              {minVisKm !== null && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Lowest forecast visibility (24h)</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {minVisKm.toFixed(1)} km
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
