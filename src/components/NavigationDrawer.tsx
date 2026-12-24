import { useEffect } from 'react';
import {
  CalendarDays,
  Compass,
  Download,
  Gauge,
  LayoutDashboard,
  Map,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { MetroLogoMark } from './MetroLogoMark';
import { getRouteById } from '../utils/routes';
import type { NavSectionId } from '../types/weather';

interface NavItem {
  id: NavSectionId;
  path: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  isAi?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'home',
    path: getRouteById('home').path,
    label: 'Home',
    description: 'Main weather dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'metro-ai',
    path: getRouteById('metro-ai').path,
    label: 'Metro AI',
    description: 'AI weather & seasonal analyst',
    icon: Sparkles,
    isAi: true,
  },
  {
    id: 'seasonal-intelligence',
    path: getRouteById('seasonal-intelligence').path,
    label: 'Seasonal Intelligence',
    description: 'Harmattan & Winter monitoring',
    icon: Compass,
  },
  {
    id: 'weather-map',
    path: getRouteById('weather-map').path,
    label: 'Weather Map',
    description: 'Interactive location map',
    icon: Map,
  },
  {
    id: 'forecast',
    path: getRouteById('forecast').path,
    label: 'Forecast',
    description: 'Hourly, 7-day & rain trends',
    icon: CalendarDays,
  },
  {
    id: 'weather-details',
    path: getRouteById('weather-details').path,
    label: 'Weather Details',
    description: 'Humidity, wind, UV & sun',
    icon: Gauge,
  },
  {
    id: 'settings',
    path: getRouteById('settings').path,
    label: 'Settings',
    description: 'Units, theme & location',
    icon: Settings,
  },
];

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
  locationLabel?: string;
  showInstallAction?: boolean;
  onOpenInstall?: () => void;
}

export function NavigationDrawer({
  isOpen,
  onClose,
  activeSection,
  onNavigate,
  locationLabel,
  showInstallAction = false,
  onOpenInstall,
}: NavigationDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-300 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity duration-300"
      />

      {/* Slide-out Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Metro Weather navigation"
        className={`relative h-full w-[min(320px,86vw)] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <MetroLogoMark size={34} className="shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-base font-extrabold italic tracking-tight leading-tight">
                <span className="text-slate-900 dark:text-white">METRO</span>{' '}
                <span className="text-sky-600 dark:text-sky-400">WEATHER</span>
              </p>
              {locationLabel && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{locationLabel}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main pages" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.path}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                    return;
                  }
                  e.preventDefault();
                  onNavigate(item.id);
                  onClose();
                }}
                className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isActive
                    ? item.isAi
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : item.isAi
                      ? 'text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${
                    isActive
                      ? item.isAi
                        ? 'bg-indigo-600 text-white'
                        : 'bg-sky-600 text-white'
                      : item.isAi
                        ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium truncate">{item.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.description}
                  </span>
                </span>
              </a>
            );
          })}
        </nav>

        <div className="px-4 py-3.5 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2.5">
          {showInstallAction && onOpenInstall && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInstall();
              }}
              className="w-full h-10 px-3.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
            All pages stay synced with your selected location.
          </p>
        </div>
      </aside>
    </div>
  );
}
