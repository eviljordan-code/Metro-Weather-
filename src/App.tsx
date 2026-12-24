import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Crosshair, Search, Sparkles, WifiOff } from 'lucide-react';
import { DashboardSkeleton } from './components/DashboardSkeleton';
import { Header } from './components/Header';
import { MetroLogoMark } from './components/MetroLogoMark';
import { NavigationDrawer } from './components/NavigationDrawer';
import { PageHeader } from './components/PageHeader';
import {
  PWAInstalledToast,
  PWAInstallPrompt,
  PWAUpdateToast,
} from './components/PWAInstallPrompt';
import { QuotaBanner } from './components/QuotaBanner';
import { SplashScreen } from './components/SplashScreen';
import { MetroAISection } from './components/sections/MetroAISection';
import { ForecastPage } from './pages/ForecastPage';
import { HomePage } from './pages/HomePage';
import { SeasonalIntelligencePage } from './pages/SeasonalIntelligencePage';
import { SettingsPage } from './pages/SettingsPage';
import { WeatherDetailsPage } from './pages/WeatherDetailsPage';
import { WeatherMapPage } from './pages/WeatherMapPage';
import { usePWAInstall } from './hooks/usePWAInstall';
import { reverseGeocodeCoordinates } from './services/geocodingApi';
import { fetchSeasonalIntelligence } from './services/seasonalApi';
import { fetchWeatherForecast } from './services/weatherApi';
import { useAppRoute } from './utils/routes';
import {
  buildDailyForecast,
  buildHourlyForecast,
  formatCoordinates,
} from './utils/weatherCodes';
import type { SeasonalAnalysisResult } from './seasonal-intelligence/seasonal-types';
import type {
  GeocodingCityResult,
  LocationNotice,
  NavSectionId,
  SelectedLocation,
  TempUnit,
  ThemeMode,
  WeatherForecastResponse,
} from './types/weather';

const UNIT_STORAGE_KEY = 'metro-weather-unit';
const THEME_STORAGE_KEY = 'metro-weather-theme';
const LEGACY_UNIT_STORAGE_KEY = 'weatherly-unit';
const LEGACY_THEME_STORAGE_KEY = 'weatherly-theme';

function getInitialUnit(): TempUnit {
  try {
    const saved = localStorage.getItem(UNIT_STORAGE_KEY) ?? localStorage.getItem(LEGACY_UNIT_STORAGE_KEY);
    return saved === 'F' ? 'F' : 'C';
  } catch {
    return 'C';
  }
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) ?? localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export default function App() {
  const { activePage, navigate } = useAppRoute();

  const [unit, setUnit] = useState<TempUnit>(getInitialUnit);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [location, setLocation] = useState<SelectedLocation | null>(null);
  const [forecast, setForecast] = useState<WeatherForecastResponse | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLocating, setIsLocating] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [locationNotice, setLocationNotice] = useState<LocationNotice | null>(null);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [showSplash, setShowSplash] = useState(true);
  const [autoInstallVisible, setAutoInstallVisible] = useState(false);
  const [manualInstallOpen, setManualInstallOpen] = useState(false);
  const hasAutoPromptedRef = useRef(false);

  const [seasonalResult, setSeasonalResult] = useState<SeasonalAnalysisResult | null>(null);
  const [seasonalKey, setSeasonalKey] = useState<string | null>(null);
  const [isLoadingSeasonal, setIsLoadingSeasonal] = useState(false);
  const [seasonalError, setSeasonalError] = useState<string | null>(null);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<{ id: number; text: string } | null>(null);

  const pwa = usePWAInstall();

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const weatherAbortRef = useRef<AbortController | null>(null);
  const seasonalAbortRef = useRef<AbortController | null>(null);
  const geocodeAbortRef = useRef<AbortController | null>(null);
  const hasInitialRequestedRef = useRef(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Persist unit preference
  useEffect(() => {
    try {
      localStorage.setItem(UNIT_STORAGE_KEY, unit);
    } catch {
      // ignore storage errors
    }
  }, [unit]);

  // Listen for Google Maps quota exhaustion events
  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Keep canonical link & og:url synced cleanly to root origin (never exposing GPS coords)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const { protocol, host } = window.location;
    if ((protocol !== 'https:' && protocol !== 'http:') || !host) return;
    const canonicalPath = activePage === 'home' ? '/' : window.location.pathname;
    const canonicalUrl = `${protocol}//${host}${canonicalPath}`;
    const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalEl && canonicalEl.href !== canonicalUrl) {
      canonicalEl.setAttribute('href', canonicalUrl);
    }
    const ogUrlEl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (ogUrlEl && ogUrlEl.content !== canonicalUrl) {
      ogUrlEl.setAttribute('content', canonicalUrl);
    }
  }, [activePage]);

  // Track browser online/offline state
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Keep selected location's local clock updated
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Show the custom install prompt once automatically after the splash finishes when eligible
  useEffect(() => {
    if (showSplash || hasAutoPromptedRef.current || !pwa.isEligibleForAutoPrompt) return;
    const timer = window.setTimeout(() => {
      hasAutoPromptedRef.current = true;
      setAutoInstallVisible(true);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [showSplash, pwa.isEligibleForAutoPrompt]);

  // Hide install modal automatically if user finishes installation
  useEffect(() => {
    if (pwa.isInstalled) {
      setAutoInstallVisible(false);
      setManualInstallOpen(false);
    }
  }, [pwa.isInstalled]);

  const loadWeatherForCoords = useCallback(
    async (latitude: number, longitude: number, opts?: { forceRefresh?: boolean }) => {
      weatherAbortRef.current?.abort();
      const controller = new AbortController();
      weatherAbortRef.current = controller;

      if (opts?.forceRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoadingWeather(true);
      }
      setWeatherError(null);

      try {
        const { data } = await fetchWeatherForecast(latitude, longitude, {
          forceRefresh: opts?.forceRefresh,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setForecast(data);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setWeatherError(
            (err as Error).message || 'Unable to load weather forecast right now. Please try again.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingWeather(false);
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  const requestCurrentLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setIsLocating(false);
      setLocationNotice({
        type: 'unsupported',
        title: 'Location detection is not supported',
        message: 'Your browser does not support geolocation. Search for any city above to view its forecast.',
      });
      return;
    }

    setIsLocating(true);
    setLocationNotice(null);
    setWeatherError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setIsLocating(false);

        const initialLabel = formatCoordinates(latitude, longitude);
        setLocation({
          name: initialLabel,
          latitude,
          longitude,
          isCurrentLocation: true,
          hasResolvedName: false,
        });

        // Fetch weather immediately for exact GPS coordinates
        void loadWeatherForCoords(latitude, longitude);

        // Reverse-geocode via server proxy to display city, region, and country
        geocodeAbortRef.current?.abort();
        const geoController = new AbortController();
        geocodeAbortRef.current = geoController;

        reverseGeocodeCoordinates(latitude, longitude, geoController.signal)
          .then((place) => {
            if (geoController.signal.aborted || !place || place.quotaExceeded) return;
            const resolvedName = place.city || place.region || place.country;
            if (!resolvedName) return;

            setLocation((prev) => {
              if (
                !prev ||
                !prev.isCurrentLocation ||
                Math.abs(prev.latitude - latitude) > 0.001 ||
                Math.abs(prev.longitude - longitude) > 0.001
              ) {
                return prev;
              }
              return {
                ...prev,
                name: resolvedName,
                region: place.region && place.region !== resolvedName ? place.region : undefined,
                country: place.country && place.country !== resolvedName ? place.country : undefined,
                formattedAddress: place.formattedAddress || undefined,
                hasResolvedName: true,
              };
            });
          })
          .catch((err) => {
            if ((err as Error).name !== 'AbortError') {
              console.warn('Reverse geocoding unavailable:', err);
            }
          });
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationNotice({
            type: 'permission_denied',
            title: 'Location permission denied',
            message:
              'Metro Weather does not substitute an approximate location. Allow location access in your browser settings or search for a city manually.',
          });
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setLocationNotice({
            type: 'gps_unavailable',
            title: 'Location unavailable',
            message:
              'Your device location services could not determine your position. Search for any city above to check the weather.',
          });
        } else if (error.code === error.TIMEOUT) {
          setLocationNotice({
            type: 'timeout',
            title: 'Location request timed out',
            message:
              'Getting your exact coordinates took too long. You can try again or search for a city manually.',
          });
        } else {
          setLocationNotice({
            type: 'gps_unavailable',
            title: 'Could not detect location',
            message: 'Please search for a city above or retry location access.',
          });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  }, [loadWeatherForCoords]);

  // Trigger geolocation once on mount
  useEffect(() => {
    if (hasInitialRequestedRef.current) return;
    hasInitialRequestedRef.current = true;
    requestCurrentLocation();
  }, [requestCurrentLocation]);

  const handleSelectCity = useCallback(
    (city: GeocodingCityResult) => {
      geocodeAbortRef.current?.abort();
      setLocationNotice(null);
      setLocation({
        name: city.name,
        region: city.admin1 && city.admin1 !== city.name ? city.admin1 : undefined,
        country: city.country && city.country !== city.name ? city.country : undefined,
        latitude: city.latitude,
        longitude: city.longitude,
        isCurrentLocation: false,
        hasResolvedName: true,
      });
      void loadWeatherForCoords(city.latitude, city.longitude);
    },
    [loadWeatherForCoords]
  );

  const loadSeasonalForForecast = useCallback(
    async (
      loc: SelectedLocation,
      wx: WeatherForecastResponse,
      opts?: { forceRefresh?: boolean }
    ) => {
      const targetKey = `${loc.latitude.toFixed(2)},${loc.longitude.toFixed(2)}:${wx.current.time.slice(0, 13)}`;
      seasonalAbortRef.current?.abort();
      const controller = new AbortController();
      seasonalAbortRef.current = controller;

      setIsLoadingSeasonal(true);
      setSeasonalError(null);
      try {
        const { result } = await fetchSeasonalIntelligence({
          latitude: loc.latitude,
          longitude: loc.longitude,
          forecast: wx,
          forceRefresh: opts?.forceRefresh,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setSeasonalResult(result);
          setSeasonalKey(targetKey);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSeasonalError('Seasonal monitoring is temporarily unavailable.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingSeasonal(false);
        }
      }
    },
    []
  );

  // Compute current seasonal cache key
  const currentSeasonalKey =
    location && forecast
      ? `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}:${forecast.current.time.slice(0, 13)}`
      : null;

  // Fetch seasonal data only when visiting Seasonal Intelligence or Metro AI, reusing cached result across pages
  useEffect(() => {
    if (!location || !forecast || !currentSeasonalKey) {
      setSeasonalResult(null);
      setSeasonalKey(null);
      setSeasonalError(null);
      return;
    }
    const needsSeasonal = activePage === 'seasonal-intelligence' || activePage === 'metro-ai';
    if (!needsSeasonal) return;
    if (seasonalKey === currentSeasonalKey && seasonalResult) return;

    void loadSeasonalForForecast(location, forecast);
    return () => {
      seasonalAbortRef.current?.abort();
    };
  }, [activePage, location, forecast, currentSeasonalKey, seasonalKey, seasonalResult, loadSeasonalForForecast]);

  const handleRefresh = useCallback(() => {
    if (location) {
      void loadWeatherForCoords(location.latitude, location.longitude, { forceRefresh: true });
      if (forecast && (activePage === 'seasonal-intelligence' || activePage === 'metro-ai')) {
        void loadSeasonalForForecast(location, forecast, { forceRefresh: true });
      }
    } else {
      requestCurrentLocation();
    }
  }, [location, forecast, activePage, loadWeatherForCoords, loadSeasonalForForecast, requestCurrentLocation]);

  const handleFocusSearch = useCallback(() => {
    searchInputRef.current?.focus();
    searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  const handleNavigate = useCallback(
    (id: NavSectionId) => {
      navigate(id);
    },
    [navigate]
  );

  const handleAskSeasonalAI = useCallback(
    (promptQuestion: string) => {
      setPendingAiPrompt({ id: Date.now(), text: promptQuestion });
      navigate('metro-ai');
    },
    [navigate]
  );

  const hourlyData = useMemo(
    () => (forecast ? buildHourlyForecast(forecast) : null),
    [forecast]
  );
  const dailyData = useMemo(
    () => (forecast ? buildDailyForecast(forecast) : []),
    [forecast]
  );

  const isSettingsPage = activePage === 'settings';
  const showInitialLoading = !isSettingsPage && (isLocating || isLoadingWeather) && !forecast && !weatherError;
  const showEmptyPrompt = !isSettingsPage && !location && !isLocating && !isLoadingWeather;
  const hasForecastReady = Boolean(location && forecast && hourlyData && dailyData.length > 0);
  const activeSeasonalResult =
    currentSeasonalKey && seasonalKey === currentSeasonalKey ? seasonalResult : null;

  const isAppReady = !isLocating && !isLoadingWeather;
  const splashProgress = isAppReady
    ? 100
    : forecast
      ? 92
      : isLoadingWeather
        ? 68
        : isLocating
          ? 34
          : 18;
  const splashStatus = forecast
    ? 'Forecast ready'
    : weatherError
      ? 'Ready to retry or search'
      : locationNotice
        ? 'Ready — search any city'
        : isLoadingWeather
          ? 'Loading live forecast…'
          : isLocating
            ? 'Detecting your location…'
            : 'Initializing Metro Weather…';

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <div
      id="top"
      className="w-full max-w-none box-border overflow-x-clip min-h-screen flex flex-col bg-[#F4F7FA] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100"
    >
      {showSplash && (
        <SplashScreen
          startupProgress={splashProgress}
          statusLabel={splashStatus}
          isAppReady={isAppReady}
          onFinish={handleSplashFinish}
        />
      )}

      {quotaExceeded && <QuotaBanner />}

      <NavigationDrawer
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeSection={activePage}
        onNavigate={handleNavigate}
        locationLabel={location ? [location.name, location.country].filter(Boolean).join(', ') : undefined}
        showInstallAction={!pwa.isInstalled}
        onOpenInstall={() => setManualInstallOpen(true)}
      />

      <PWAInstallPrompt
        isOpen={!pwa.isInstalled && (manualInstallOpen || (autoInstallVisible && !pwa.hasDismissed))}
        canPromptNatively={pwa.canPromptNatively}
        isIOS={pwa.isIOS}
        isAndroid={pwa.isAndroid}
        onInstall={async () => {
          const outcome = await pwa.install();
          setAutoInstallVisible(false);
          setManualInstallOpen(false);
          return outcome;
        }}
        onDismiss={() => {
          setAutoInstallVisible(false);
          setManualInstallOpen(false);
          pwa.dismiss();
        }}
      />

      <PWAUpdateToast
        visible={pwa.updateAvailable}
        onUpdate={pwa.applyUpdate}
        onDismiss={pwa.dismissUpdate}
      />

      <PWAInstalledToast visible={pwa.justInstalled} />

      <Header
        unit={unit}
        onUnitChange={setUnit}
        theme={theme}
        onThemeToggle={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        isLocating={isLocating}
        isCurrentLocation={Boolean(location?.isCurrentLocation)}
        onSelectCity={handleSelectCity}
        onUseCurrentLocation={requestCurrentLocation}
        onGoHome={() => handleNavigate('home')}
        onOpenMenu={() => setMenuOpen(true)}
        isMenuOpen={menuOpen}
        searchInputRef={searchInputRef}
      />

      <main className="flex-1 w-full max-w-none box-border min-w-0 px-4 sm:px-6 lg:px-8 pb-12 space-y-5">
        {/* Offline Banner */}
        {isOffline && (
          <div
            role="alert"
            className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-4 py-3 flex items-center gap-3 text-sm text-amber-900 dark:text-amber-200"
          >
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              You are currently offline. Reconnect to the internet to fetch live weather forecasts and search cities.
            </span>
          </div>
        )}

        {/* Location Notice Banner */}
        {locationNotice && !showEmptyPrompt && !isSettingsPage && (
          <div
            role="status"
            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {locationNotice.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {locationNotice.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleFocusSearch}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              Search city
            </button>
          </div>
        )}

        {/* Weather API Error */}
        {weatherError && !isSettingsPage && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/70 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                  Unable to load forecast
                </h2>
                <p className="mt-1 text-sm text-rose-800/90 dark:text-rose-300/90">{weatherError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Settings Page works even without an active location */}
        {isSettingsPage && (
          <SettingsPage
            unit={unit}
            onUnitChange={setUnit}
            theme={theme}
            onThemeChange={setTheme}
            location={location}
            isLocating={isLocating}
            onUseCurrentLocation={requestCurrentLocation}
            onFocusSearch={handleFocusSearch}
            isInstalled={pwa.isInstalled}
            onOpenInstall={() => setManualInstallOpen(true)}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {/* Initial loading skeleton */}
        {showInitialLoading && <DashboardSkeleton />}

        {/* Friendly empty state when location permission denied / unavailable and no city searched yet */}
        {showEmptyPrompt && (
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 px-6 py-14 sm:py-16 text-center">
            <div className="mx-auto mb-5 flex items-center justify-center">
              <MetroLogoMark size={64} />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              {locationNotice ? locationNotice.title : 'Check the weather anywhere'}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              {locationNotice
                ? locationNotice.message
                : 'Allow location access for your exact local forecast, or search for any city worldwide.'}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleFocusSearch}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors"
              >
                <Search className="w-4 h-4" />
                Search for a city
              </button>
              <button
                type="button"
                onClick={requestCurrentLocation}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors"
              >
                <Crosshair className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Try location again
              </button>
            </div>
          </section>
        )}

        {/* Active Page Content (shared location & forecast state across all routes) */}
        {!isSettingsPage && hasForecastReady && location && forecast && hourlyData && (
          <div className={`w-full min-w-0 transition-opacity duration-200 ${isLoadingWeather ? 'opacity-65' : 'opacity-100'}`}>
            {activePage === 'home' && (
              <HomePage
                location={location}
                forecast={forecast}
                hourlyItems={hourlyData.items}
                dailyItems={dailyData}
                currentVisibilityMeters={hourlyData.currentVisibilityMeters}
                unit={unit}
                now={now}
                onNavigate={handleNavigate}
              />
            )}

            {activePage === 'metro-ai' && (
              <div className="w-full min-w-0 space-y-5">
                <PageHeader
                  title="Metro AI"
                  subtitle={`AI weather & seasonal analyst for ${location.name}${location.country ? `, ${location.country}` : ''}`}
                  icon={<Sparkles className="w-5 h-5" />}
                  accentClass="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
                  onBackHome={() => handleNavigate('home')}
                />
                <MetroAISection
                  location={location}
                  forecast={forecast}
                  hourlyItems={hourlyData.items}
                  dailyItems={dailyData}
                  currentVisibilityMeters={hourlyData.currentVisibilityMeters}
                  currentUvIndex={hourlyData.currentUvIndex}
                  currentPressureHpa={hourlyData.currentPressureHpa}
                  currentDewPointC={hourlyData.currentDewPointC}
                  unit={unit}
                  now={now}
                  seasonalResult={activeSeasonalResult}
                  pendingPrompt={pendingAiPrompt}
                  onPendingPromptHandled={() => setPendingAiPrompt(null)}
                />
              </div>
            )}

            {activePage === 'seasonal-intelligence' && (
              <SeasonalIntelligencePage
                location={location}
                result={activeSeasonalResult}
                isLoading={isLoadingSeasonal}
                error={seasonalError}
                unit={unit}
                onRetry={() => {
                  void loadSeasonalForForecast(location, forecast, { forceRefresh: true });
                }}
                onBackHome={() => handleNavigate('home')}
                onAskMetroAI={handleAskSeasonalAI}
              />
            )}

            {activePage === 'weather-map' && (
              <WeatherMapPage
                location={location}
                forecast={forecast}
                unit={unit}
                isLocating={isLocating}
                quotaExceeded={quotaExceeded}
                onUseCurrentLocation={requestCurrentLocation}
                onBackHome={() => handleNavigate('home')}
                onNavigate={handleNavigate}
              />
            )}

            {activePage === 'forecast' && (
              <ForecastPage
                location={location}
                forecast={forecast}
                hourlyItems={hourlyData.items}
                dailyItems={dailyData}
                unit={unit}
                onBackHome={() => handleNavigate('home')}
              />
            )}

            {activePage === 'weather-details' && (
              <WeatherDetailsPage
                location={location}
                forecast={forecast}
                hourlyItems={hourlyData.items}
                dailyItems={dailyData}
                currentVisibilityMeters={hourlyData.currentVisibilityMeters}
                currentUvIndex={hourlyData.currentUvIndex}
                currentPressureHpa={hourlyData.currentPressureHpa}
                currentDewPointC={hourlyData.currentDewPointC}
                unit={unit}
                now={now}
                onBackHome={() => handleNavigate('home')}
              />
            )}
          </div>
        )}
      </main>

      <footer className="w-full max-w-none box-border px-4 sm:px-6 lg:px-8 py-6 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span>Metro Weather · Real-time forecasts by Open-Meteo</span>
          <span aria-hidden="true">·</span>
          <a
            href="/settings"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              handleNavigate('settings');
            }}
            className="hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2"
          >
            Settings &amp; About
          </a>
        </div>
        <div className="flex items-center gap-3">
          <span>Map data &amp; geocoding by Google Maps Platform</span>
          <span aria-hidden="true">·</span>
          <a
            href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2"
          >
            Terms
          </a>
        </div>
      </footer>
    </div>
  );
}
