import {
  CheckCircle2,
  Crosshair,
  Download,
  Loader2,
  MapPin,
  Moon,
  Search,
  Settings,
  Sun,
  Thermometer,
} from 'lucide-react';
import { AboutMetroWeather } from '../components/AboutMetroWeather';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { formatCoordinates } from '../utils/weatherCodes';
import type { SelectedLocation, TempUnit, ThemeMode } from '../types/weather';

interface SettingsPageProps {
  unit: TempUnit;
  onUnitChange: (unit: TempUnit) => void;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  location: SelectedLocation | null;
  isLocating: boolean;
  onUseCurrentLocation: () => void;
  onFocusSearch: () => void;
  isInstalled: boolean;
  onOpenInstall: () => void;
  onBackHome: () => void;
}

export function SettingsPage({
  unit,
  onUnitChange,
  theme,
  onThemeChange,
  location,
  isLocating,
  onUseCurrentLocation,
  onFocusSearch,
  isInstalled,
  onOpenInstall,
  onBackHome,
}: SettingsPageProps) {
  return (
    <div className="w-full min-w-0 space-y-5">
      <PageHeader
        title="Settings"
        subtitle="Manage temperature units, appearance, location preferences, and app installation"
        icon={<Settings className="w-5 h-5" />}
        onBackHome={onBackHome}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Temperature Unit */}
        <Reveal variant="fade-up">
          <section className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Thermometer className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Temperature Unit
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Applies immediately across Home, Forecast, Weather Details, Seasonal Intelligence, and Metro AI.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Temperature unit preference">
              <button
                type="button"
                onClick={() => onUnitChange('C')}
                className={`px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                  unit === 'C'
                    ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Celsius (°C)
              </button>
              <button
                type="button"
                onClick={() => onUnitChange('F')}
                className={`px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                  unit === 'F'
                    ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Fahrenheit (°F)
              </button>
            </div>
          </section>
        </Reveal>

        {/* Theme Preferences */}
        <Reveal variant="fade-up" delay={50}>
          <section className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Theme Preference
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Choose light or dark mode. Your preference is saved automatically on this device.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Theme preference">
              <button
                type="button"
                onClick={() => onThemeChange('light')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                  theme === 'light'
                    ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onThemeChange('dark')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                  theme === 'dark'
                    ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>Dark</span>
              </button>
            </div>
          </section>
        </Reveal>

        {/* Location Preferences */}
        <Reveal variant="fade-up" delay={80}>
          <section className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Location Preferences
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Every page shares your selected location. If permission is denied, Metro Weather never substitutes a guessed location.
                  </p>
                </div>
              </div>

              {location && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/75 dark:border-slate-700/70 px-3.5 py-3 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                    {location.name}
                    {location.country ? `, ${location.country}` : ''}
                  </p>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400 tabular-nums">
                    {location.isCurrentLocation ? 'Detected via GPS' : 'Manually selected city'} ·{' '}
                    {formatCoordinates(location.latitude, location.longitude)}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onUseCurrentLocation}
                disabled={isLocating}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {isLocating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" />
                )}
                <span>Use GPS location</span>
              </button>
              <button
                type="button"
                onClick={onFocusSearch}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search city</span>
              </button>
            </div>
          </section>
        </Reveal>

        {/* Progressive Web App Install */}
        <Reveal variant="fade-up" delay={110}>
          <section className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Download className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Install Metro Weather
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Add Metro Weather to your home screen for quick standalone access to live forecasts, seasonal alerts, and Metro AI.
                </p>
              </div>
            </div>

            {isInstalled ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Metro Weather is installed on this device.</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenInstall}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white text-sm font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Install App</span>
              </button>
            )}
          </section>
        </Reveal>
      </div>

      {/* Preserved SEO / About Metro Weather guide */}
      <AboutMetroWeather />
    </div>
  );
}
