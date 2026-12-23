import { Sun } from 'lucide-react';
import { AreaLineChart } from '../DetailedCharts';
import { Reveal } from '../Reveal';
import { formatUvCategory } from '../../utils/weatherCodes';
import type { DailyItem, HourlyItem } from '../../types/weather';

interface UvSectionProps {
  hourlyItems: HourlyItem[];
  currentUvIndex: number | null;
  today: DailyItem;
}

const UV_BANDS = [
  { range: '0–2', label: 'Low', color: 'bg-emerald-500' },
  { range: '3–5', label: 'Moderate', color: 'bg-amber-400' },
  { range: '6–7', label: 'High', color: 'bg-orange-500' },
  { range: '8–10', label: 'Very High', color: 'bg-rose-500' },
  { range: '11+', label: 'Extreme', color: 'bg-fuchsia-600' },
];

export function UvSection({ hourlyItems, currentUvIndex, today }: UvSectionProps) {
  const maxUv = today.uvIndexMax;
  const displayUv = currentUvIndex ?? maxUv;
  const maxCategory = formatUvCategory(maxUv);
  const currentCategory = formatUvCategory(currentUvIndex);

  const uvReference = maxUv ?? currentUvIndex ?? 0;
  const advice =
    uvReference <= 2
      ? {
          meaning: 'Minimal solar radiation risk for most people during brief daytime exposure.',
          tips: [
            'No special sun protection is generally required for short errands.',
            'Wear sunglasses on bright days or near reflective water or snow.',
          ],
        }
      : uvReference <= 5
        ? {
            meaning: 'Moderate risk of harm from unprotected midday sun exposure.',
            tips: [
              'Apply SPF 30+ sunscreen if staying outdoors for more than 30 minutes.',
              'Seek shade around solar noon and wear UV-blocking sunglasses.',
            ],
          }
        : uvReference <= 7
          ? {
              meaning: 'High risk of skin and eye irritation during peak daylight hours.',
              tips: [
                'Use SPF 30–50+ broad-spectrum sunscreen and reapply every 2 hours.',
                'Wear a brimmed hat, sunglasses, and plan intense outdoor workouts before 10 AM or after 4 PM.',
              ],
            }
          : uvReference <= 10
            ? {
                meaning: 'Very high ultraviolet intensity. Unprotected skin can burn quickly.',
                tips: [
                  'Limit direct sun exposure between late morning and mid-afternoon.',
                  'Use SPF 50+ sunscreen, protective clothing, sunglasses, and stay in shaded areas.',
                ],
              }
            : {
                meaning: 'Extreme UV exposure. Take full precautions during daylight.',
                tips: [
                  'Avoid direct midday sun whenever possible.',
                  'Apply SPF 50+ generously, cover exposed skin, and prioritize indoor or shaded activities.',
                ],
              };

  const validHourlyUv = hourlyItems
    .filter((h): h is HourlyItem & { uvIndex: number } => h.uvIndex !== null && Number.isFinite(h.uvIndex))
    .map((h) => ({
      label: h.label,
      value: Number(h.uvIndex.toFixed(1)),
      secondaryLabel: formatUvCategory(h.uvIndex),
    }));

  const markerPosition = maxUv !== null ? Math.min(100, (maxUv / 12) * 100) : 0;

  return (
    <section id="uv" className="scroll-mt-8" aria-labelledby="uv-heading">
      <Reveal variant="fade-up">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 shrink-0">
                <Sun className="w-5 h-5" />
              </span>
              <div>
                <h2 id="uv-heading" className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  UV Index and Sun Exposure
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Peak today: {maxCategory}
                  {currentUvIndex !== null ? ` · Right now: ${currentUvIndex.toFixed(1)} (${currentCategory})` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-2 sm:text-right">
              <span className="font-display text-4xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {displayUv !== null ? displayUv.toFixed(1) : '—'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {currentUvIndex !== null ? 'current' : 'daily max'}
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              {/* Visual UV Risk Scale */}
              <div>
                <div className="relative h-3 w-full rounded-full overflow-hidden flex">
                  {UV_BANDS.map((band) => (
                    <div key={band.label} className={`flex-1 ${band.color}`} />
                  ))}
                  {maxUv !== null && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-slate-900 shadow-sm"
                      style={{ left: `${markerPosition}%` }}
                    />
                  )}
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  {UV_BANDS.map((band) => (
                    <div key={band.label}>
                      <p className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">{band.range}</p>
                      <p className="truncate">{band.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {validHourlyUv.length > 1 && (
                <AreaLineChart
                  points={validHourlyUv}
                  strokeColor="#F59E0B"
                  fillColor="#F59E0B"
                  unitLabel=""
                  minOverride={0}
                  maxOverride={Math.max(8, Math.ceil((maxUv ?? 0) + 1))}
                  valueFormatter={(v) => `UV ${v.toFixed(1)}`}
                  ariaLabel="Hourly UV index progression for the next 24 hours"
                />
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Daily UV risk ({maxUv !== null ? `${maxUv.toFixed(1)} · ${maxCategory}` : 'Unavailable'})
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {advice.meaning}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Sun protection suggestions
                </h3>
                <ul className="mt-1.5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {advice.tips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span className="mt-2 w-1 h-1 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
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
