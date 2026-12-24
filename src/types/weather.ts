export type TempUnit = 'C' | 'F';
export type ThemeMode = 'light' | 'dark';

export type NavSectionId =
  | 'home'
  | 'metro-ai'
  | 'seasonal-intelligence'
  | 'weather-map'
  | 'forecast'
  | 'weather-details'
  | 'settings';

export interface SelectedLocation {
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  formattedAddress?: string;
  isCurrentLocation: boolean;
  /** False if reverse geocoding could not resolve a place name and coordinates are shown instead */
  hasResolvedName: boolean;
}

export interface GeocodingCityResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  admin2?: string;
  timezone?: string;
}

export interface OpenMeteoCurrent {
  time: string;
  interval: number;
  temperature_2m: number;
  relative_humidity_2m: number;
  apparent_temperature: number;
  is_day: number;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  weather_code: number;
  cloud_cover: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  wind_gusts_10m: number;
  pressure_msl?: number;
  surface_pressure?: number;
  dew_point_2m?: number;
}

export interface OpenMeteoHourly {
  time: string[];
  temperature_2m: number[];
  relative_humidity_2m: number[];
  precipitation_probability: Array<number | null>;
  precipitation: number[];
  weather_code: number[];
  wind_speed_10m: number[];
  wind_direction_10m?: Array<number | null>;
  wind_gusts_10m?: Array<number | null>;
  is_day: number[];
  visibility?: Array<number | null>;
  uv_index?: Array<number | null>;
  dew_point_2m?: Array<number | null>;
  pressure_msl?: Array<number | null>;
  cloud_cover?: Array<number | null>;
  snowfall?: Array<number | null>;
}

export interface OpenMeteoDaily {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  sunrise: string[];
  sunset: string[];
  daylight_duration?: Array<number | null>;
  uv_index_max: Array<number | null>;
  precipitation_probability_max: Array<number | null>;
  precipitation_sum?: Array<number | null>;
  snowfall_sum?: Array<number | null>;
  wind_speed_10m_max: number[];
  wind_gusts_10m_max?: Array<number | null>;
}

export interface WeatherForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  timezone_abbreviation: string;
  utc_offset_seconds: number;
  elevation?: number;
  current: OpenMeteoCurrent;
  hourly: OpenMeteoHourly;
  daily: OpenMeteoDaily;
}

export interface HourlyItem {
  timeIso: string;
  label: string;
  isNow: boolean;
  temperatureC: number;
  humidity: number;
  precipitationProbability: number | null;
  precipitationMm: number;
  weatherCode: number;
  windSpeedKmh: number;
  windDirectionDeg: number | null;
  windGustsKmh: number | null;
  isDay: boolean;
  visibilityMeters: number | null;
  uvIndex: number | null;
  dewPointC: number | null;
  pressureHpa: number | null;
  cloudCover: number | null;
}

export interface DailyItem {
  dateIso: string;
  dayName: string;
  shortDate: string;
  isToday: boolean;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  sunriseIso: string;
  sunsetIso: string;
  daylightDurationSec: number | null;
  uvIndexMax: number | null;
  precipitationProbabilityMax: number | null;
  precipitationSumMm: number | null;
  windSpeedMaxKmh: number;
  windGustsMaxKmh: number | null;
}

export type LocationNoticeType = 'permission_denied' | 'gps_unavailable' | 'timeout' | 'unsupported' | 'offline' | 'geocode_failed';

export interface LocationNotice {
  type: LocationNoticeType;
  title: string;
  message: string;
}

export interface WeatherAiPossibility {
  title: string;
  detail: string;
  basis: string;
}

export interface WeatherAiRecommendation {
  category: string;
  advice: string;
}

export interface WeatherAiAnalysis {
  overview: string;
  todayOutlook: {
    morning: string;
    afternoon: string;
    evening: string;
  };
  possibilities: WeatherAiPossibility[];
  recommendations: WeatherAiRecommendation[];
  sevenDayAnalysis: {
    summary: string;
    warmestDay: string;
    coolestDay: string;
    wettestDay: string;
    windiestDay: string;
    trend: string;
  };
}

export interface WeatherAiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isError?: boolean;
}
