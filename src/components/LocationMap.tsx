import { useEffect } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { AlertCircle, Crosshair, Loader2, MapPin } from 'lucide-react';
import { formatCoordinates } from '../utils/weatherCodes';
import type { SelectedLocation } from '../types/weather';

interface LocationMapProps {
  location: SelectedLocation;
  onUseCurrentLocation: () => void;
  isLocating: boolean;
  quotaExceeded: boolean;
  className?: string;
  mapHeightClassName?: string;
}

const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function MapCameraSync({ latitude, longitude }: { latitude: number; longitude: number }) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: latitude, lng: longitude });
  }, [map, latitude, longitude]);

  return null;
}

function MapViewport({ location }: { location: SelectedLocation }) {
  const status = useApiLoadingStatus();

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-800/70">
        <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400 mb-2" />
        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
          Google Maps could not be loaded
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[240px]">
          Verify that your Maps JavaScript API key is valid and enabled for this domain.
        </p>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {formatCoordinates(location.latitude, location.longitude)}
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat: location.latitude, lng: location.longitude }}
        defaultZoom={11}
        gestureHandling="cooperative"
        disableDefaultUI
        zoomControl
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={false}
        internalUsageAttributionIds={ATTRIBUTION_IDS}
        className="w-full h-full"
        style={{ width: '100%', height: '100%' }}
      >
        <MapCameraSync latitude={location.latitude} longitude={location.longitude} />
        <AdvancedMarker
          position={{ lat: location.latitude, lng: location.longitude }}
          title={location.name}
        >
          <Pin
            background="#0284C7"
            borderColor="#FFFFFF"
            glyphColor="#FFFFFF"
            scale={1.05}
          />
        </AdvancedMarker>
      </GoogleMap>
    </div>
  );
}

export function LocationMap({
  location,
  onUseCurrentLocation,
  isLocating,
  quotaExceeded,
  className = '',
  mapHeightClassName = 'min-h-[210px]',
}: LocationMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const hasValidKey = Boolean(apiKey && apiKey.trim() !== '' && apiKey !== 'YOUR_GOOGLE_MAPS_API_KEY');

  return (
    <section
      aria-label="Selected location map"
      className={`w-full min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 flex flex-col h-full min-h-[296px] ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            Location Map
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
            {formatCoordinates(location.latitude, location.longitude)}
          </p>
        </div>

        <button
          type="button"
          onClick={onUseCurrentLocation}
          disabled={isLocating}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {isLocating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600 dark:text-sky-400" />
          ) : (
            <Crosshair className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          )}
          <span>My location</span>
        </button>
      </div>

      <div className={`relative flex-1 ${mapHeightClassName} w-full rounded-xl overflow-hidden border border-slate-200/70 dark:border-slate-800`}>
        {!hasValidKey ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-800/70">
            <MapPin className="w-6 h-6 text-sky-600 dark:text-sky-400 mb-2" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
              Interactive map unavailable
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[240px]">
              Set <code className="font-mono text-[11px]">VITE_GOOGLE_MAPS_API_KEY</code> in your environment to enable the map view.
            </p>
          </div>
        ) : quotaExceeded ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-amber-50/70 dark:bg-amber-950/30">
            <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400 mb-2" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
              Map temporarily unavailable
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-[240px]">
              Google Maps Platform quota has been reached. Weather forecasting continues normally.
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {location.name} · {formatCoordinates(location.latitude, location.longitude)}
            </p>
          </div>
        ) : (
          <APIProvider apiKey={apiKey!} libraries={['marker']} language="en">
            <MapViewport location={location} />
          </APIProvider>
        )}
      </div>
    </section>
  );
}
