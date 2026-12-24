import { ChevronRight, Map, MapPin } from 'lucide-react';
import { LocationMap } from '../components/LocationMap';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import {
  formatCoordinates,
  formatTemp,
  getWeatherInfo,
} from '../utils/weatherCodes';
import type {
  NavSectionId,
  SelectedLocation,
  TempUnit,
  WeatherForecastResponse,
} from '../types/weather';

interface WeatherMapPageProps {
  location: SelectedLocation;
  forecast: WeatherForecastResponse;
  unit: TempUnit;
  isLocating: boolean;
  quotaExceeded: boolean;
  onUseCurrentLocation: () => void;
  onBackHome: () => void;
  onNavigate: (page: NavSectionId) => void;
}

export function WeatherMapPage({
  location,
  forecast,
  unit,
  isLocating,
  quotaExceeded,
  onUseCurrentLocation,
  onBackHome,
  onNavigate,
}: WeatherMapPageProps) {
  const weatherLabel = getWeatherInfo(forecast.current.weather_code).label;
  const fullLocationLabel = [location.name, location.region, location.country]
    .filter((v, i, arr): v is string => Boolean(v) && arr.indexOf(v) === i)
    .join(', ');

  return (
    <div className="w-full min-w-0 space-y-5">
      <PageHeader
        title="Weather Map"
        subtitle={`Interactive map for ${fullLocationLabel}`}
        icon={<Map className="w-5 h-5" />}
        onBackHome={onBackHome}
      />

      <Reveal variant="fade-up">
        <LocationMap
          location={location}
          onUseCurrentLocation={onUseCurrentLocation}
          isLocating={isLocating}
          quotaExceeded={quotaExceeded}
          className="min-h-[420px] sm:min-h-[500px] lg:min-h-[560px]"
          mapHeightClassName="min-h-[340px] sm:min-h-[420px] lg:min-h-[480px]"
        />
      </Reveal>

      <Reveal variant="fade-up" delay={60}>
        <section
          aria-label="Selected map location details"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 min-w-0">
            <InfoItem
              label="Location"
              value={location.name}
              sub={location.isCurrentLocation ? 'Detected GPS' : 'Selected city'}
            />
            <InfoItem
              label="Coordinates"
              value={formatCoordinates(location.latitude, location.longitude)}
            />
            <InfoItem
              label="Current Weather"
              value={formatTemp(forecast.current.temperature_2m, unit)}
              sub={weatherLabel}
            />
            <InfoItem
              label="Timezone"
              value={forecast.timezone_abbreviation}
              sub={
                typeof forecast.elevation === 'number'
                  ? `Elev. ${Math.round(forecast.elevation)} m`
                  : forecast.timezone
              }
            />
          </div>

          <a
            href="/forecast"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onNavigate('forecast');
            }}
            className="inline-flex items-center justify-center gap-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>View forecast</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </section>
      </Reveal>
    </div>
  );
}

function InfoItem({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 truncate tabular-nums">
        {value}
      </p>
      {sub && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{sub}</p>
      )}
    </div>
  );
}
