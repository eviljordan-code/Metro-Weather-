export type SeasonalPhenomenon = 'harmattan' | 'winter' | 'none';

export type HarmattanStage =
  | 'early_signals'
  | 'possible_onset'
  | 'active'
  | 'weakening'
  | 'inactive';

export type WinterStage =
  | 'cooling_signals'
  | 'approaching'
  | 'active'
  | 'severe_cold'
  | 'weakening'
  | 'inactive';

export type SeasonalStage = HarmattanStage | WinterStage;

export type ConfidenceLevel = 'low' | 'moderate' | 'high';

export type Hemisphere = 'northern' | 'southern' | 'tropical';

export type IndicatorAssessment = 'supporting' | 'neutral' | 'opposing' | 'unavailable';

export interface SeasonalIndicator {
  id: string;
  label: string;
  value: string;
  assessment: IndicatorAssessment;
  detail: string;
}

export interface DustAerosolSnapshot {
  available: boolean;
  source: string;
  fetchedAt?: string;
  unavailableReason?: string;
  currentDustUgm3: number | null;
  currentPm10Ugm3: number | null;
  currentPm25Ugm3: number | null;
  currentAod: number | null;
  currentEuropeanAqi: number | null;
  currentUsAqi: number | null;
  peakDustNext72hUgm3: number | null;
  avgDustNext72hUgm3: number | null;
  peakAodNext72h: number | null;
  peakPm10Next72hUgm3: number | null;
  dustTrend: 'rising' | 'steady' | 'easing' | 'unavailable';
  forecastHoursCount: number;
}

export interface SnowColdSnapshot {
  snowfallDataAvailable: boolean;
  currentSnowfallCm: number | null;
  snowfallNext72hCm: number | null;
  snowfall7dTotalCm: number | null;
  snowDaysCount: number;
  windChillC: number | null;
  freezingHoursNext72h: number;
  freezingDaysCount: number;
  frostRiskDaysCount: number;
  icePrecipHoursNext72h: number;
}

export interface SeasonalWeatherSnapshot {
  latitude: number;
  longitude: number;
  elevationMeters: number | null;
  timezone: string;
  currentTimeIso: string;
  current: {
    temperatureC: number;
    apparentTempC: number;
    relativeHumidity: number;
    dewPointC: number | null;
    pressureHpa: number | null;
    windSpeedKmh: number;
    windDirectionDeg: number;
    windGustsKmh: number;
    visibilityMeters: number | null;
    cloudCover: number;
    weatherCode: number;
    snowfallCm: number | null;
    precipitationMm: number;
  };
  hourly: {
    time: string[];
    temperatureC: number[];
    relativeHumidity: number[];
    dewPointC: Array<number | null>;
    pressureHpa: Array<number | null>;
    windSpeedKmh: number[];
    windDirectionDeg: Array<number | null>;
    windGustsKmh: Array<number | null>;
    visibilityMeters: Array<number | null>;
    weatherCode: number[];
    snowfallCm: Array<number | null>;
    precipitationMm: number[];
  };
  daily: {
    time: string[];
    weatherCode: number[];
    tempMaxC: number[];
    tempMinC: number[];
    precipSumMm: Array<number | null>;
    windMaxKmh: number[];
    snowfallSumCm: Array<number | null>;
  };
}

export interface ConfidenceAssessment {
  level: ConfidenceLevel;
  label: string;
  summary: string;
  factors: string[];
}

export interface HarmattanAssessment {
  inMonitoringRegion: boolean;
  subRegion: 'sahel_inland' | 'savanna' | 'coastal_west_africa' | 'outside_region';
  stage: HarmattanStage;
  stageNumber: 1 | 2 | 3 | 4 | 5;
  stageLabel: string;
  summary: string;
  expectedWindow: string;
  expectedChanges: string[];
  indicators: SeasonalIndicator[];
  confidence: ConfidenceAssessment;
  observedMetrics: {
    neWindShareNext72hPercent: number;
    avgHumidityNext48hPercent: number;
    minHumidityNext48hPercent: number | null;
    dewPointDepressionC: number | null;
    diurnalRangeC: number | null;
    pressureHpa: number | null;
    visibilityKm: number | null;
  };
  supportingSignals: number;
  opposingSignals: number;
  hasDustData: boolean;
}

export interface WinterAssessment {
  hemisphere: Hemisphere;
  isContextualWinterSeason: boolean;
  isUnusualTropicalCold: boolean;
  stage: WinterStage;
  stageNumber: 1 | 2 | 3 | 4 | 5 | 0;
  stageLabel: string;
  summary: string;
  expectedWindow: string;
  expectedChanges: string[];
  indicators: SeasonalIndicator[];
  confidence: ConfidenceAssessment;
  snowCold: SnowColdSnapshot;
  observedMetrics: {
    currentTempC: number;
    windChillC: number | null;
    minTempNext7dC: number | null;
    maxTempNext7dC: number | null;
    avgTempFirst48hC: number | null;
    avgTempDays4to7C: number | null;
    freezingDaysCount: number;
    coldDaysCount: number;
  };
  supportingSignals: number;
  opposingSignals: number;
}

export interface SeasonalSourceInfo {
  name: string;
  role: string;
  status: 'active' | 'unavailable' | 'optional_unconfigured';
  detail?: string;
}

export interface SeasonalAnalysisResult {
  location: {
    latitude: number;
    longitude: number;
    timezone: string;
    hemisphere: Hemisphere;
  };
  primary: SeasonalPhenomenon;
  statusTitle: string;
  stageLabel: string;
  stageNumber: number;
  shortSummary: string;
  expectedWindow: string;
  expectedChanges: string[];
  confidence: ConfidenceAssessment;
  forecastPeriod: string;
  observationBasis: {
    observedConditionsNote: string;
    forecastNote: string;
    seasonalOutlookNote: string;
  };
  dust: DustAerosolSnapshot;
  harmattan: HarmattanAssessment | null;
  winter: WinterAssessment | null;
  indicators: SeasonalIndicator[];
  sources: SeasonalSourceInfo[];
  lastUpdatedIso: string;
  limitations: string[];
}

export interface SeasonalAiContextSummary {
  statusTitle: string;
  primary: SeasonalPhenomenon;
  stageLabel: string;
  confidenceLevel: ConfidenceLevel;
  confidenceSummary: string;
  shortSummary: string;
  expectedWindow: string;
  forecastPeriod: string;
  keyIndicators: Array<{ label: string; value: string; assessment: IndicatorAssessment }>;
  dustAvailable: boolean;
  dustNote: string;
  snowfallDataAvailable: boolean | null;
  lastUpdatedIso: string;
  sources: string[];
}
