import {
  ChevronRight,
  CloudRain,
  Droplets,
  Eye,
  Wind,
} from 'lucide-react';
import { CurrentWeatherCard } from '../components/CurrentWeatherCard';
import { Reveal } from '../components/Reveal';
import { WeatherIcon } from '../components/WeatherIcon';
import {
  convertTemp,
  formatTemp,
  formatVisibility,
  formatWindDirection,
  getWeatherInfo,
} from '../utils/weatherCodes';
import type {
  DailyItem,
  HourlyItem,
  NavSectionId,
  SelectedLocation,
  TempUnit,
  WeatherForecastResponse,
} from '../types/weather';

interface HomePageProps {
  location: SelectedLocation;
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  dailyItems: DailyItem[];
  currentVisibilityMeters: number | null;
  unit: TempUnit;
  now: Date;
  onNavigate: (page: NavSectionId) => void;
}

function buildShortSummary(
  forecast: WeatherForecastResponse,
  today: DailyItem,
  unit: TempUnit
): string {
  const { current } = forecast;
  const condition = getWeatherInfo(current.weather_code).label.toLowerCase();
  const hi = formatTemp(today.tempMaxC, unit);
  const lo = formatTemp(today.tempMinC, unit);
  const rainChance = today.precipitationProbabilityMax;
  const wind = Math.round(current.wind_speed_10m);
  const windDir = formatWindDirection(current.wind_direction_10m);

  const rainPart =
    rainChance !== null && rainChance >= 35
      ? ` Rain chance reaches ${Math.round(rainChance)}% today.`
      : rainChance !== null && rainChance >= 15
        ? ` Low chance of passing showers (${Math.round(rainChance)}%).`
        : ' Mostly dry conditions expected today.';

  return `Currently ${condition} with a high of ${hi} and low of ${lo}. Winds from ${windDir} at ${wind} km/h.${rainPart}`;
}

export function HomePage({
  location,
  forecast,
  hourlyItems,
  dailyItems,
  currentVisibilityMeters,
  unit,
  now,
  onNavigate,
}: HomePageProps) {
  const { current } = forecast;
  const today = dailyItems[0];
  const compactHourly = hourlyItems.slice(0, 12);
  const weekMinC = Math.min(...dailyItems.map((d) => d.tempMinC));
  const weekMaxC = Math.max(...dailyItems.map((d) => d.tempMaxC));
  const spanC = Math.max(1, weekMaxC - weekMinC);
  const visibilityFormatted = formatVisibility(currentVisibilityMeters);

  const essentialMetrics = [
    {
      label: 'Humidity',
      value: `${Math.round(current.relative_humidity_2m)}%`,
      note:
        current.relative_humidity_2m >= 70
          ? 'Humid air'
          : current.relative_humidity_2m <= 35
            ? 'Dry air'
            : 'Comfortable',
      icon: Droplets,
    },
    {
      label: 'Wind',
      value: `${Math.round(current.wind_speed_10m)} km/h`,
      note: `${formatWindDirection(current.wind_direction_10m)} · Gusts ${Math.round(current.wind_gusts_10m)}`,
      icon: Wind,
    },
    {
      label: 'Rain chance',
      value:
        today.precipitationProbabilityMax !== null
          ? `${Math.round(today.precipitationProbabilityMax)}%`
          : '—',
      note:
        current.snowfall > 0
          ? `${current.snowfall.toFixed(1)} cm snow now`
          : current.precipitation > 0
            ? `${current.precipitation.toFixed(1)} mm now`
            : 'Today max',
      icon: CloudRain,
    },
    {
      label: 'Visibility',
      value: visibilityFormatted ?? '—',
      note:
        currentVisibilityMeters !== null
          ? currentVisibilityMeters >= 10000
            ? 'Clear view'
            : currentVisibilityMeters >= 4000
              ? 'Moderate'
              : 'Reduced'
          : 'Not reported',
      icon: Eye,
    },
  ];

  const handleLinkClick = (e: React.MouseEvent, page: NavSectionId) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(page);
  };

  return (
    <div className="w-full min-w-0 space-y-4 sm:space-y-5">
      {/* Main Hero Weather Card */}
      <Reveal variant="fade-up">
        <CurrentWeatherCard
          location={location}
          forecast={forecast}
          unit={unit}
          now={now}
        />
      </Reveal>

      {/* Short Weather Summary */}
      <Reveal variant="fade-up" delay={50}>
        <section
          aria-label="Short weather summary"
          className="w-full min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {buildShortSummary(forecast, today, unit)}
          </p>
        </section>
      </Reveal>

      {/* Essential Weather Indicators (Humidity, Wind, Rain Chance, Visibility) */}
      <Reveal variant="fade-up" delay={80}>
        <section
          aria-label="Essential weather indicators"
          className="w-full min-w-0 grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {essentialMetrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <article
                key={metric.label}
                className="min-w-0 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 px-3.5 py-3 sm:px-4 sm:py-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{metric.label}</span>
                  <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                </div>
                <p className="mt-1.5 font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {metric.value}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  {metric.note}
                </p>
              </article>
            );
          })}
        </section>
      </Reveal>

      {/* Compact Hourly Forecast (Next 12 hours) */}
      <Reveal variant="fade-up" delay={100}>
        <section
          aria-label="Compact hourly forecast"
          className="w-full min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                Hourly Forecast
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Next 12 hours · {forecast.timezone_abbreviation}
              </p>
            </div>
            <a
              href="/forecast"
              onClick={(e) => handleLinkClick(e, 'forecast')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 transition-colors whitespace-nowrap"
            >
              <span>Full forecast</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="hourly-scroll flex items-stretch gap-2 overflow-x-auto pb-2 -mx-1 px-1 snap-x snap-mandatory">
            {compactHourly.map((item) => {
              const rainProb = item.precipitationProbability;
              return (
                <div
                  key={item.timeIso}
                  className={`snap-start shrink-0 w-[68px] sm:w-[74px] rounded-xl px-2 py-2.5 flex flex-col items-center justify-between gap-1.5 ${
                    item.isNow
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap tabular-nums ${
                      item.isNow ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.label}
                  </span>
                  <WeatherIcon code={item.weatherCode} isDay={item.isDay} size={28} />
                  <span className="font-display text-sm font-semibold tabular-nums">
                    {formatTemp(item.temperatureC, unit)}
                  </span>
                  <span
                    className={`text-[10px] tabular-nums ${
                      item.isNow
                        ? 'text-sky-100'
                        : (rainProb ?? 0) >= 30
                          ? 'text-sky-600 dark:text-sky-400 font-medium'
                          : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {rainProb !== null ? `${Math.round(rainProb)}%` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* Compact 7-Day Forecast Preview */}
      <Reveal variant="fade-up" delay={120}>
        <section
          aria-label="Compact seven-day forecast preview"
          className="w-full min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-3 mb-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                7-Day Forecast
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily temperature range preview
              </p>
            </div>
            <a
              href="/weather-details"
              onClick={(e) => handleLinkClick(e, 'weather-details')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 transition-colors whitespace-nowrap"
            >
              <span>All details</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/75">
            {dailyItems.map((day) => {
              const leftPct = ((day.tempMinC - weekMinC) / spanC) * 100;
              const widthPct = Math.max(8, ((day.tempMaxC - day.tempMinC) / spanC) * 100);
              const rainProb = day.precipitationProbabilityMax;

              return (
                <div
                  key={day.dateIso}
                  className="py-2.5 grid grid-cols-[minmax(68px,0.9fr)_30px_38px_minmax(96px,1.5fr)] sm:grid-cols-[minmax(100px,1.1fr)_36px_minmax(52px,0.5fr)_minmax(150px,2fr)] items-center gap-2 sm:gap-3 min-w-0"
                >
                  <span
                    className={`text-sm font-medium truncate ${
                      day.isToday
                        ? 'text-sky-700 dark:text-sky-400 font-semibold'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {day.dayName}
                  </span>

                  <div className="flex items-center justify-center">
                    <WeatherIcon code={day.weatherCode} isDay={true} size={26} />
                  </div>

                  <span
                    className={`text-xs tabular-nums ${
                      (rainProb ?? 0) >= 30
                        ? 'text-sky-600 dark:text-sky-400 font-medium'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {rainProb !== null ? `${Math.round(rainProb)}%` : '—'}
                  </span>

                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span className="w-7 sm:w-8 text-right text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {formatTemp(day.tempMinC, unit)}
                    </span>
                    <div
                      className="relative flex-1 min-w-[24px] h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
                      aria-label={`Range ${Math.round(convertTemp(day.tempMinC, unit))} to ${Math.round(convertTemp(day.tempMaxC, unit))} degrees ${unit}`}
                    >
                      <div
                        className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 via-sky-500 to-amber-400 dark:from-sky-500 dark:via-cyan-400 dark:to-amber-400"
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                        }}
                      />
                    </div>
                    <span className="w-7 sm:w-8 text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                      {formatTemp(day.tempMaxC, unit)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
