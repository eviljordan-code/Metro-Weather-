import { useCallback, useEffect, useState } from 'react';
import type { NavSectionId } from '../types/weather';

export interface RouteDefinition {
  id: NavSectionId;
  path: string;
  title: string;
  description: string;
}

export const ROUTES: RouteDefinition[] = [
  {
    id: 'home',
    path: '/',
    title: 'Metro Weather – Live Weather Forecasts, 7-Day Forecast & AI Weather Insights',
    description:
      'Get real-time weather conditions, accurate hourly updates, 7-day forecasts and detailed weather insights. Explore intelligent weather analysis with Metro AI.',
  },
  {
    id: 'metro-ai',
    path: '/metro-ai',
    title: 'Metro AI – Metro Weather',
    description:
      'Ask Metro AI about live forecasts, seasonal Harmattan or winter conditions, and practical weather recommendations.',
  },
  {
    id: 'seasonal-intelligence',
    path: '/seasonal-intelligence',
    title: 'Seasonal Intelligence – Metro Weather',
    description:
      'Monitor Harmattan dust signals and winter cold conditions with live atmospheric indicators, confidence levels, and onset windows.',
  },
  {
    id: 'weather-map',
    path: '/weather-map',
    title: 'Weather Map – Metro Weather',
    description:
      'Explore your detected or searched city on an interactive Google Maps view synced to live Metro Weather conditions.',
  },
  {
    id: 'forecast',
    path: '/forecast',
    title: 'Forecast – Metro Weather',
    description:
      'View the complete 24-hour forecast, 7-day outlook, temperature trends, precipitation totals, and wind forecasts.',
  },
  {
    id: 'weather-details',
    path: '/weather-details',
    title: 'Weather Details – Metro Weather',
    description:
      'Detailed breakdown of humidity, wind speed and direction, visibility, UV index, atmospheric pressure, sunrise, and sunset.',
  },
  {
    id: 'settings',
    path: '/settings',
    title: 'Settings – Metro Weather',
    description:
      'Customize Metro Weather temperature units, light or dark theme, location preferences, and app installation options.',
  },
];

const ROUTE_BY_ID = new Map<NavSectionId, RouteDefinition>(ROUTES.map((r) => [r.id, r]));
const ROUTE_BY_PATH = new Map<string, RouteDefinition>(ROUTES.map((r) => [r.path, r]));

export function normalizePathname(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '');
  return clean === '' ? '/' : clean.toLowerCase();
}

export function resolveRouteFromPath(pathname: string): RouteDefinition {
  const normalized = normalizePathname(pathname);
  return ROUTE_BY_PATH.get(normalized) ?? ROUTES[0];
}

export function getRouteById(id: NavSectionId): RouteDefinition {
  return ROUTE_BY_ID.get(id) ?? ROUTES[0];
}

export function useAppRoute() {
  const [route, setRoute] = useState<RouteDefinition>(() => {
    if (typeof window === 'undefined') return ROUTES[0];
    return resolveRouteFromPath(window.location.pathname);
  });

  // Sync browser back/forward buttons
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      setRoute(resolveRouteFromPath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Keep page <title> aligned with active dedicated page
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = route.title;
  }, [route]);

  const navigate = useCallback((id: NavSectionId, options?: { replace?: boolean }) => {
    const target = getRouteById(id);
    if (typeof window !== 'undefined') {
      const currentNorm = normalizePathname(window.location.pathname);
      if (currentNorm !== target.path) {
        if (options?.replace) {
          window.history.replaceState({ routeId: target.id }, '', target.path);
        } else {
          window.history.pushState({ routeId: target.id }, '', target.path);
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setRoute(target);
  }, []);

  return {
    route,
    activePage: route.id,
    navigate,
  };
}
