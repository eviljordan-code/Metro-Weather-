import { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Loader2,
  MapPin,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { MetroLogoMark } from './MetroLogoMark';
import { searchCities } from '../services/geocodingApi';
import type { GeocodingCityResult, TempUnit, ThemeMode } from '../types/weather';

interface HeaderProps {
  unit: TempUnit;
  onUnitChange: (unit: TempUnit) => void;
  theme: ThemeMode;
  onThemeToggle: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  isLocating: boolean;
  isCurrentLocation: boolean;
  onSelectCity: (city: GeocodingCityResult) => void;
  onUseCurrentLocation: () => void;
  onGoHome?: () => void;
  onOpenMenu: () => void;
  isMenuOpen: boolean;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export function Header({
  unit,
  onUnitChange,
  theme,
  onThemeToggle,
  onRefresh,
  isRefreshing,
  isLocating,
  isCurrentLocation,
  onSelectCity,
  onUseCurrentLocation,
  onGoHome,
  onOpenMenu,
  isMenuOpen,
  searchInputRef,
}: HeaderProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodingCityResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hasSearched, setHasSearched] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    abortRef.current?.abort();

    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearchError(null);
      setIsSearching(false);
      setHasSearched(false);
      setActiveIndex(-1);
      return;
    }

    debounceTimerRef.current = window.setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      setIsSearching(true);
      setSearchError(null);

      try {
        const results = await searchCities(trimmed, controller.signal);
        setSuggestions(results);
        setHasSearched(true);
        setActiveIndex(results.length > 0 ? 0 : -1);
        setDropdownOpen(true);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError((err as Error).message || 'Could not search cities right now.');
          setSuggestions([]);
          setHasSearched(true);
          setDropdownOpen(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 280);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query]);

  const handleSelect = (city: GeocodingCityResult) => {
    onSelectCity(city);
    setQuery('');
    setSuggestions([]);
    setDropdownOpen(false);
    setHasSearched(false);
    setActiveIndex(-1);
    searchInputRef.current?.blur();
  };

  const handleClear = () => {
    setQuery('');
    setSuggestions([]);
    setSearchError(null);
    setHasSearched(false);
    setDropdownOpen(false);
    if (!isCurrentLocation) {
      onUseCurrentLocation();
    } else {
      searchInputRef.current?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (suggestions.length > 0) {
      const pick = activeIndex >= 0 && activeIndex < suggestions.length ? suggestions[activeIndex] : suggestions[0];
      handleSelect(pick);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsSearching(true);
    setSearchError(null);

    try {
      const results = await searchCities(trimmed, controller.signal);
      if (results.length > 0) {
        handleSelect(results[0]);
      } else {
        setSuggestions([]);
        setHasSearched(true);
        setDropdownOpen(true);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setSearchError((err as Error).message || 'Could not search cities right now.');
        setHasSearched(true);
        setDropdownOpen(true);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (suggestions.length ? (prev + 1) % suggestions.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        suggestions.length ? (prev - 1 + suggestions.length) % suggestions.length : -1
      );
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  const showClearOrReset = query.length > 0 || !isCurrentLocation;

  return (
    <header className="w-full max-w-none box-border px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-4">
      <div className="w-full min-w-0 flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
        {/* Brand + Hamburger + Mobile Icon Controls */}
        <div className="flex items-center justify-between gap-2 min-w-0 w-full md:w-auto md:shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open navigation menu"
              aria-expanded={isMenuOpen}
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <a
              href="/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                if (onGoHome) {
                  onGoHome();
                } else {
                  onUseCurrentLocation();
                }
              }}
              className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0 text-slate-900 dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
              aria-label="Metro Weather home"
            >
              <MetroLogoMark size={32} className="shrink-0 sm:w-[38px] sm:h-[38px]" />
              <span className="font-display text-[15px] sm:text-xl font-extrabold italic tracking-tight truncate">
                <span className="text-slate-900 dark:text-white">METRO</span>{' '}
                <span className="bg-gradient-to-r from-sky-500 to-blue-600 dark:from-sky-300 dark:to-sky-500 bg-clip-text text-transparent">
                  WEATHER
                </span>
              </span>
            </a>
          </div>

          {/* Mobile right-side quick actions (keeps top row comfortable even at 320px) */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh weather"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onThemeToggle}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Row 2 on mobile / Center on desktop: City Search Bar (+ mobile °C/°F toggle) */}
        <div className="flex items-center gap-2 w-full min-w-0 md:flex-1">
          <div ref={containerRef} className="relative flex-1 min-w-0 w-full">
            <form onSubmit={handleSubmit} role="search" className="relative w-full">
              <Search
                className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim().length >= 2) {
                    setDropdownOpen(true);
                  }
                }}
                onFocus={() => {
                  if (query.trim().length >= 2 || hasSearched) {
                    setDropdownOpen(true);
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search any city worldwide..."
                aria-label="Search for a city"
                aria-expanded={dropdownOpen}
                aria-autocomplete="list"
                autoComplete="off"
                className="w-full h-11 pl-10 pr-20 sm:pr-24 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-colors"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {isSearching && (
                  <Loader2 className="w-4 h-4 text-sky-600 dark:text-sky-400 animate-spin mr-1" aria-label="Searching" />
                )}
                {showClearOrReset && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title={query.length > 0 ? 'Clear search' : 'Return to my current location'}
                    aria-label={query.length > 0 ? 'Clear search' : 'Return to my current location'}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onUseCurrentLocation}
                  disabled={isLocating}
                  title="Use my current location"
                  aria-label="Use my current location"
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors disabled:opacity-60 ${
                    isCurrentLocation
                      ? 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60'
                      : 'text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isLocating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Crosshair className="w-4 h-4" />
                  )}
                </button>
              </div>
            </form>

            {/* Suggestions Dropdown */}
            {dropdownOpen && (
              <div
                role="listbox"
                aria-label="City suggestions"
                className="absolute left-0 right-0 mt-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg shadow-slate-900/5 dark:shadow-black/30 overflow-hidden z-40"
              >
                {searchError ? (
                  <div className="px-4 py-3 text-sm text-rose-600 dark:text-rose-400">{searchError}</div>
                ) : isSearching && suggestions.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Searching cities...
                  </div>
                ) : suggestions.length > 0 ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {suggestions.map((city, idx) => {
                      const details = [city.admin1, city.country].filter(Boolean).join(', ');
                      const isActive = idx === activeIndex;
                      return (
                        <li key={city.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => handleSelect(city)}
                            className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors ${
                              isActive
                                ? 'bg-sky-50 dark:bg-sky-950/50 text-slate-900 dark:text-white'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate">{city.name}</p>
                              {details && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{details}</p>
                              )}
                            </div>
                            <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                              {city.latitude.toFixed(1)}, {city.longitude.toFixed(1)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : hasSearched ? (
                  <div className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                    No matching cities found for &ldquo;{query.trim()}&rdquo;. Try another spelling or a nearby city.
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Mobile °C/°F unit toggle aligned cleanly beside the search bar */}
          <div
            className="flex md:hidden items-center p-1 h-11 rounded-xl bg-slate-200/75 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/70 shrink-0"
            role="group"
            aria-label="Temperature unit"
          >
            <button
              type="button"
              onClick={() => onUnitChange('C')}
              className={`px-2.5 h-full text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-w-[32px] ${
                unit === 'C'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              °C
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('F')}
              className={`px-2.5 h-full text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-w-[32px] ${
                unit === 'F'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              °F
            </button>
          </div>
        </div>

        {/* Desktop Utility Controls */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <div
            className="flex items-center p-1 rounded-lg bg-slate-200/75 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/70"
            role="group"
            aria-label="Temperature unit"
          >
            <button
              type="button"
              onClick={() => onUnitChange('C')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                unit === 'C'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              °C
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('F')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                unit === 'F'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              °F
            </button>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh weather data"
            aria-label="Refresh weather data"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onThemeToggle}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
