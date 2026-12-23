import { Gauge } from 'lucide-react';
import { AreaLineChart } from '../DetailedCharts';
import { Reveal } from '../Reveal';
import { formatTemp } from '../../utils/weatherCodes';
import type { HourlyItem, TempUnit, WeatherForecastResponse } from '../../types/weather';

interface AtmosphereSectionProps {
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  currentPressureHpa: number | null;
  currentDewPointC: number | null;
  unit: TempUnit;
}

export function AtmosphereSection({
  forecast,
  hourlyItems,
  currentPressureHpa,
  currentDewPointC,
  unit,
}: AtmosphereSectionProps) {
  const { current } = forecast;
  const feelsDeltaC = current.apparent_temperature - current.temperature_2m;

  const pressureSeries = hourlyItems
    .filter((h): h is HourlyItem & { pressureHpa: number } => h.pressureHpa !== null && Number.isFinite(h.pressureHpa))
    .map((h) => ({
      label: h.label,
      value: Math.round(h.pressureHpa * 10) / 10,
      secondaryLabel: `${Math.round(h.cloudCover ?? current.cloud_cover)}% cloud`,
    }));

  const pressureTrend = (() => {
    if (pressureSeries.length < 6) return 'Steady';
    const diff = pressureSeries[5].value - pressureSeries[0].value;
    if (diff >= 1.5) return 'Rising';
    if (diff <= -1.5) return 'Falling';
    return 'Steady';
  })();

  const pressureNote =
    pressureTrend === 'Rising'
      ? 'Rising air pressure often accompanies stabilizing or gradually clearing skies.'
      : pressureTrend === 'Falling'
        ? 'Falling air pressure can signal approaching clouds, breezier air, or a shift toward rain.'
        : 'Steady air pressure generally supports relatively consistent near-term conditions.';

  const feelNote =
    feelsDeltaC >= 2
      ? `Humidity and sunlight make the air feel noticeably warmer than the thermometer reading.`
      : feelsDeltaC <= -2
        ? `Wind or lower humidity makes it feel cooler outside than the actual air temperature.`
        : `Feels-like temperature aligns closely with the measured air temperature right now.`;

  const metricRows = [
    { label: 'Temperature', value: `${formatTemp(current.temperature_2m, unit)}${unit}` },
    { label: 'Feels like', value: `${formatTemp(current.apparent_temperature, unit)}${unit}` },
    {
      label: 'Atmospheric pressure',
      value: currentPressureHpa !== null ? `${Math.round(currentPressureHpa)} hPa` : 'Unavailable',
    },
    { label: 'Cloud cover', value: `${Math.round(current.cloud_cover)}%` },
    { label: 'Relative humidity', value: `${Math.round(current.relative_humidity_2m)}%` },
    {
      label: 'Dew point',
      value: currentDewPointC !== null ? `${formatTemp(currentDewPointC, unit)}${unit}` : 'Unavailable',
    },
    { label: 'Precipitation', value: `${current.precipitation.toFixed(1)} mm` },
    { label: 'Pressure trend (6h)', value: pressureSeries.length >= 6 ? pressureTrend : 'Unavailable' },
  ];

  return (
    <section id="atmosphere" className="scroll-mt-8" aria-labelledby="atmosphere-heading">
      <Reveal variant="fade-up">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                <Gauge className="w-5 h-5" />
              </span>
              <div>
                <h2 id="atmosphere-heading" className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Atmospheric Conditions
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Pressure, cloud cover, dew point &amp; thermal perception
                </p>
              </div>
            </div>

            {currentPressureHpa !== null && (
              <div className="flex items-baseline gap-2 sm:text-right">
                <span className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {Math.round(currentPressureHpa)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">hPa · {pressureTrend}</span>
              </div>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-100 dark:border-slate-800/80">
            {metricRows.map((row) => (
              <div key={row.label} className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">{row.label}</p>
                <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {row.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              {pressureSeries.length > 1 ? (
                <AreaLineChart
                  points={pressureSeries}
                  strokeColor="#6366F1"
                  fillColor="#6366F1"
                  unitLabel=" hPa"
                  valueFormatter={(v) => `${Math.round(v)} hPa`}
                  ariaLabel="Hourly sea-level atmospheric pressure trend for the next 24 hours"
                />
              ) : (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-5 text-sm text-slate-600 dark:text-slate-300">
                  Hourly pressure trend data is unavailable for this location.
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Reading the atmosphere
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pressureNote} {feelNote}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Cloud cover &amp; moisture
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Sky cloud coverage is currently {Math.round(current.cloud_cover)}%.
                  {currentDewPointC !== null
                    ? ` With a dew point of ${formatTemp(currentDewPointC, unit)}${unit}, the closer the dew point sits to the air temperature, the damper the air feels.`
                    : ''}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
