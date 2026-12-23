import { useRef } from 'react';
import { ChevronLeft, ChevronRight, Droplets } from 'lucide-react';
import { WeatherIcon } from './WeatherIcon';
import { convertTemp, formatTemp } from '../utils/weatherCodes';
import type { HourlyItem, TempUnit } from '../types/weather';

interface HourlyForecastProps {
  items: HourlyItem[];
  unit: TempUnit;
  timezoneAbbr: string;
}

export function HourlyForecast({ items, unit, timezoneAbbr }: HourlyForecastProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(260, el.clientWidth * 0.7);
    el.scrollBy({ left: direction === 'left' ? -distance : distance, behavior: 'smooth' });
  };

  if (items.length === 0) return null;

  // Build subtle SVG sparkline points for the next 24 hours
  const temps = items.map((item) => convertTemp(item.temperatureC, unit));
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const range = Math.max(1, maxTemp - minTemp);

  const svgWidth = 1000;
  const svgHeight = 52;
  const padY = 10;
  const points = temps.map((t, idx) => {
    const x = items.length === 1 ? svgWidth / 2 : (idx / (items.length - 1)) * svgWidth;
    const y = padY + (1 - (t - minTemp) / range) * (svgHeight - padY * 2);
    return { x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${svgWidth} ${svgHeight} L 0 ${svgHeight} Z`;

  return (
    <section
      aria-label="Hourly forecast for the next 24 hours"
      className="w-full min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-6 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Hourly Forecast
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Next 24 hours · Local time ({timezoneAbbr})
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleScroll('left')}
            aria-label="Scroll hourly forecast left"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleScroll('right')}
            aria-label="Scroll hourly forecast right"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Subtle temperature curve overview */}
      <div className="mb-4 px-1" aria-hidden="true">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none" className="w-full h-11 overflow-visible">
          <defs>
            <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#tempAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#0284C7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="dark:stroke-sky-400"
          />
          {points[0] && (
            <circle
              cx={points[0].x}
              cy={points[0].y}
              r="4.5"
              className="fill-sky-600 dark:fill-sky-400 stroke-white dark:stroke-slate-900"
              strokeWidth="2"
            />
          )}
        </svg>
        <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 mt-1 tabular-nums">
          <span>24h low {Math.round(minTemp)}°{unit}</span>
          <span>24h high {Math.round(maxTemp)}°{unit}</span>
        </div>
      </div>

      {/* Horizontal scrolling hourly strip */}
      <div
        ref={scrollRef}
        className="hourly-scroll flex items-stretch gap-2.5 overflow-x-auto pb-3 pt-1 -mx-1 px-1 snap-x snap-mandatory"
      >
        {items.map((item) => {
          const rainProb = item.precipitationProbability;
          return (
            <div
              key={item.timeIso}
              className={`snap-start shrink-0 w-[76px] sm:w-[82px] rounded-xl px-2.5 py-3.5 flex flex-col items-center justify-between gap-2.5 transition-colors ${
                item.isNow
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className={`text-xs font-medium whitespace-nowrap tabular-nums ${
                  item.isNow ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.label}
              </span>

              <WeatherIcon code={item.weatherCode} isDay={item.isDay} size={34} />

              <span className="font-display text-base font-semibold tabular-nums">
                {formatTemp(item.temperatureC, unit)}
              </span>

              <div
                className={`flex items-center gap-0.5 text-[11px] tabular-nums ${
                  item.isNow
                    ? 'text-sky-100'
                    : (rainProb ?? 0) >= 30
                      ? 'text-sky-600 dark:text-sky-400 font-medium'
                      : 'text-slate-400 dark:text-slate-500'
                }`}
                title="Probability of precipitation"
              >
                <Droplets className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{rainProb !== null ? `${Math.round(rainProb)}%` : '—'}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
