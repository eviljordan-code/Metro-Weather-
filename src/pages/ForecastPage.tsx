import { CalendarDays } from 'lucide-react';
import { DailyForecast } from '../components/DailyForecast';
import { HourlyForecast } from '../components/HourlyForecast';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { PrecipitationSection } from '../components/sections/PrecipitationSection';
import { WindSection } from '../components/sections/WindSection';
import { formatTemp } from '../utils/weatherCodes';
import type {
  DailyItem,
  HourlyItem,
  SelectedLocation,
  TempUnit,
  WeatherForecastResponse,
} from '../types/weather';

interface ForecastPageProps {
  location: SelectedLocation;
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  dailyItems: DailyItem[];
  unit: TempUnit;
  onBackHome: () => void;
}

export function ForecastPage({
  location,
  forecast,
  hourlyItems,
  dailyItems,
  unit,
  onBackHome,
}: ForecastPageProps) {
  const warmestDay = dailyItems.reduce((best, d) => (d.tempMaxC > best.tempMaxC ? d : best), dailyItems[0]);
  const coolestDay = dailyItems.reduce((best, d) => (d.tempMinC < best.tempMinC ? d : best), dailyItems[0]);
  const avgSwingC =
    dailyItems.reduce((sum, d) => sum + (d.tempMaxC - d.tempMinC), 0) / Math.max(1, dailyItems.length);
  const totalPrecipMm = dailyItems.reduce((sum, d) => sum + (d.precipitationSumMm ?? 0), 0);

  return (
    <div className="w-full min-w-0 space-y-5">
      <PageHeader
        title="Forecast"
        subtitle={`24-hour outlook, 7-day forecast, precipitation & wind trends for ${location.name}`}
        icon={<CalendarDays className="w-5 h-5" />}
        onBackHome={onBackHome}
      />

      {/* 7-Day Temperature Trend Summary */}
      <Reveal variant="fade-up">
        <section
          aria-label="Seven-day temperature trend summary"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <TrendTile
            label="Warmest day"
            value={formatTemp(warmestDay.tempMaxC, unit)}
            sub={`${warmestDay.dayName} · ${warmestDay.shortDate}`}
          />
          <TrendTile
            label="Coolest night"
            value={formatTemp(coolestDay.tempMinC, unit)}
            sub={`${coolestDay.dayName} · ${coolestDay.shortDate}`}
          />
          <TrendTile
            label="Avg daily swing"
            value={`${Math.round(unit === 'F' ? avgSwingC * 1.8 : avgSwingC)}°${unit}`}
            sub="High minus low"
          />
          <TrendTile
            label="7-day rain total"
            value={`${totalPrecipMm.toFixed(1)} mm`}
            sub="Forecast accumulation"
          />
        </section>
      </Reveal>

      <Reveal variant="fade-up" delay={50}>
        <HourlyForecast
          items={hourlyItems}
          unit={unit}
          timezoneAbbr={forecast.timezone_abbreviation}
        />
      </Reveal>

      <Reveal variant="fade-up" delay={80}>
        <DailyForecast days={dailyItems} unit={unit} />
      </Reveal>

      <PrecipitationSection
        forecast={forecast}
        hourlyItems={hourlyItems}
        dailyItems={dailyItems}
      />

      <WindSection
        forecast={forecast}
        hourlyItems={hourlyItems}
        today={dailyItems[0]}
      />
    </div>
  );
}

function TrendTile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 px-4 py-3.5 min-w-0">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
        {value}
      </p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{sub}</p>
    </div>
  );
}
