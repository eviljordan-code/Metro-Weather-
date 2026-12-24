import { evaluateHarmattan } from './harmattan-engine.ts';
import { detectHemisphere, evaluateWinter } from './winter-engine.ts';
import type {
  DustAerosolSnapshot,
  SeasonalAiContextSummary,
  SeasonalAnalysisResult,
  SeasonalSourceInfo,
  SeasonalWeatherSnapshot,
} from './seasonal-types.ts';

function buildForecastPeriodLabel(dailyTimes: string[]): string {
  if (dailyTimes.length === 0) return 'Current observations';
  const start = dailyTimes[0];
  const end = dailyTimes[dailyTimes.length - 1];
  return start && end ? `${start} to ${end} (7-day forecast)` : 'Next 7 days';
}

/**
 * Combines Harmattan and Winter engines and selects AT MOST ONE relevant
 * seasonal watch for the user's location so the UI stays clean and accurate.
 */
export function classifySeasonalConditions(
  weather: SeasonalWeatherSnapshot,
  dust: DustAerosolSnapshot,
  fetchedAtIso = new Date().toISOString()
): SeasonalAnalysisResult {
  const hemisphere = detectHemisphere(weather.latitude);
  const harmattan = evaluateHarmattan(weather, dust);
  const winter = evaluateWinter(weather);

  const sources: SeasonalSourceInfo[] = [
    {
      name: 'Open-Meteo Weather Forecast API',
      role: 'Current conditions, 7-day forecast, wind, humidity, pressure, visibility & snowfall',
      status: 'active',
    },
    {
      name: 'Copernicus CAMS via Open-Meteo Air Quality API',
      role: 'Dust concentration, PM10/PM2.5 & Aerosol Optical Depth (AOD)',
      status: dust.available ? 'active' : 'unavailable',
      detail: dust.available ? undefined : dust.unavailableReason || 'Dust monitoring data is currently unavailable.',
    },
    {
      name: 'Historical Climatology / NASA Earthdata / NiMet',
      role: 'Optional baseline anomaly & regional agency feeds',
      status: 'optional_unconfigured',
      detail:
        'Not directly connected because these external services require separate credentials or do not provide an open public JSON API.',
    },
  ];

  const forecastPeriod = buildForecastPeriodLabel(weather.daily.time);

  const limitations: string[] = [
    'Classifications rely on live forecast models and current readings — seasonal onset dates are directional windows, not guaranteed dates.',
    'Historical multi-decade temperature anomalies are not queried per request so forecasts stay fast.',
  ];
  if (!dust.available && harmattan.inMonitoringRegion) {
    limitations.push('Dust monitoring data is currently unavailable; Harmattan confidence is reduced.');
  }
  if (!winter.snowCold.snowfallDataAvailable && hemisphere !== 'tropical') {
    limitations.push('Snowfall forecast series is unavailable for this snapshot; winter assessment uses temperature, wind chill, and frost indicators.');
  }

  // Choose AT MOST ONE active watch
  const harmattanIsRelevant = harmattan.inMonitoringRegion && harmattan.stage !== 'inactive';
  const winterIsRelevant = winter.stage !== 'inactive';

  if (harmattanIsRelevant) {
    return {
      location: {
        latitude: Number(weather.latitude.toFixed(4)),
        longitude: Number(weather.longitude.toFixed(4)),
        timezone: weather.timezone,
        hemisphere,
      },
      primary: 'harmattan',
      statusTitle: 'Harmattan Watch',
      stageLabel: harmattan.stageLabel,
      stageNumber: harmattan.stageNumber,
      shortSummary: harmattan.summary,
      expectedWindow: harmattan.expectedWindow,
      expectedChanges: harmattan.expectedChanges,
      confidence: harmattan.confidence,
      forecastPeriod,
      observationBasis: {
        observedConditionsNote: `Observed snapshot at ${weather.currentTimeIso.slice(0, 16).replace('T', ' ')}: ${Math.round(weather.current.relativeHumidity)}% RH, wind ${Math.round(weather.current.windSpeedKmh)} km/h from ${Math.round(weather.current.windDirectionDeg)}°${dust.available && dust.currentDustUgm3 !== null ? `, CAMS dust ${Math.round(dust.currentDustUgm3)} μg/m³` : ''}.`,
        forecastNote: `Short-range 48–72h trend tracks wind persistence (${harmattan.observedMetrics.neWindShareNext72hPercent}% NE), humidity, and ${dust.available ? `CAMS dust (${dust.dustTrend})` : 'visibility/pressure proxies (dust feed unavailable)'}.`,
        seasonalOutlookNote:
          'Seasonal windows are broad outlooks derived from multi-day model persistence rather than guaranteed transition dates.',
      },
      dust,
      harmattan,
      winter: null,
      indicators: harmattan.indicators,
      sources,
      lastUpdatedIso: fetchedAtIso,
      limitations,
    };
  }

  if (winterIsRelevant) {
    return {
      location: {
        latitude: Number(weather.latitude.toFixed(4)),
        longitude: Number(weather.longitude.toFixed(4)),
        timezone: weather.timezone,
        hemisphere,
      },
      primary: 'winter',
      statusTitle: winter.isUnusualTropicalCold ? 'Cool Spell Watch' : 'Winter Watch',
      stageLabel: winter.stageLabel,
      stageNumber: winter.stageNumber,
      shortSummary: winter.summary,
      expectedWindow: winter.expectedWindow,
      expectedChanges: winter.expectedChanges,
      confidence: winter.confidence,
      forecastPeriod,
      observationBasis: {
        observedConditionsNote: `Observed snapshot at ${weather.currentTimeIso.slice(0, 16).replace('T', ' ')}: ${Math.round(weather.current.temperatureC)}°C${winter.snowCold.windChillC !== null ? ` (wind chill ${winter.snowCold.windChillC.toFixed(1)}°C)` : ''}, wind ${Math.round(weather.current.windSpeedKmh)} km/h.`,
        forecastNote: `7-day forecast shows lows down to ${winter.observedMetrics.minTempNext7dC !== null ? `${Math.round(winter.observedMetrics.minTempNext7dC)}°C` : 'N/A'}, ${winter.snowCold.freezingDaysCount} freezing day${winter.snowCold.freezingDaysCount === 1 ? '' : 's'}${winter.snowCold.snowfallDataAvailable ? `, and ${winter.snowCold.snowfall7dTotalCm ?? 0} cm snow` : ''}.`,
        seasonalOutlookNote:
          'Hemisphere calendar season provides background context only; classification depends on live cold, frost, wind chill, and snowfall signals.',
      },
      dust,
      harmattan: null,
      winter,
      indicators: winter.indicators,
      sources,
      lastUpdatedIso: fetchedAtIso,
      limitations,
    };
  }

  // Neutral fallback when neither Harmattan nor Winter shows active/approaching signals
  const neutralConfidence = harmattan.inMonitoringRegion ? harmattan.confidence : winter.confidence;
  const neutralIndicators = harmattan.inMonitoringRegion ? harmattan.indicators : winter.indicators;
  const neutralNote = harmattan.inMonitoringRegion
    ? dust.available
      ? 'West African wind, humidity, and CAMS dust readings show no active Harmattan pattern right now.'
      : 'West African wind and humidity readings show no active Harmattan pattern right now. Dust monitoring data is currently unavailable.'
    : hemisphere === 'tropical'
      ? 'No traditional winter season applies here, and temperatures stay within normal tropical bounds.'
      : 'Temperatures and 7-day forecast indicators remain mild without active winter or freezing signals.';

  return {
    location: {
      latitude: Number(weather.latitude.toFixed(4)),
      longitude: Number(weather.longitude.toFixed(4)),
      timezone: weather.timezone,
      hemisphere,
    },
    primary: 'none',
    statusTitle: 'No significant seasonal transition detected.',
    stageLabel: harmattan.inMonitoringRegion ? harmattan.stageLabel : 'Inactive',
    stageNumber: 0,
    shortSummary: neutralNote,
    expectedWindow: 'No clear transition signal in the current 7-day forecast',
    expectedChanges: ['Continue checking upcoming forecasts as seasonal patterns evolve.'],
    confidence: neutralConfidence,
    forecastPeriod,
    observationBasis: {
      observedConditionsNote: `Observed snapshot at ${weather.currentTimeIso.slice(0, 16).replace('T', ' ')}: ${Math.round(weather.current.temperatureC)}°C, ${Math.round(weather.current.relativeHumidity)}% RH, wind ${Math.round(weather.current.windSpeedKmh)} km/h.`,
      forecastNote: 'Upcoming 7-day forecast shows no persistent Harmattan or winter cold triggers.',
      seasonalOutlookNote:
        'Seasonal monitoring updates automatically as atmospheric conditions and forecasts change.',
    },
    dust,
    harmattan: harmattan.inMonitoringRegion ? harmattan : null,
    winter: harmattan.inMonitoringRegion ? null : winter,
    indicators: neutralIndicators,
    sources,
    lastUpdatedIso: fetchedAtIso,
    limitations,
  };
}

/**
 * Compact structured summary for Metro AI context (keeps payload well under the 32KB limit).
 */
export function buildSeasonalAiSummary(result: SeasonalAnalysisResult): SeasonalAiContextSummary {
  const dustNote = result.dust.available
    ? `Dust ${result.dust.currentDustUgm3 !== null ? `${Math.round(result.dust.currentDustUgm3)} μg/m³` : 'n/a'}, PM10 ${result.dust.currentPm10Ugm3 !== null ? `${Math.round(result.dust.currentPm10Ugm3)} μg/m³` : 'n/a'}, AOD ${result.dust.currentAod !== null ? result.dust.currentAod.toFixed(2) : 'n/a'} (trend: ${result.dust.dustTrend}).`
    : 'Dust monitoring data is currently unavailable.';

  return {
    statusTitle: result.statusTitle,
    primary: result.primary,
    stageLabel: result.stageLabel,
    confidenceLevel: result.confidence.level,
    confidenceSummary: result.confidence.summary,
    shortSummary: result.shortSummary,
    expectedWindow: result.expectedWindow,
    forecastPeriod: result.forecastPeriod,
    keyIndicators: result.indicators.slice(0, 6).map((ind) => ({
      label: ind.label,
      value: ind.value,
      assessment: ind.assessment,
    })),
    dustAvailable: result.dust.available,
    dustNote,
    snowfallDataAvailable: result.winter ? result.winter.snowCold.snowfallDataAvailable : null,
    lastUpdatedIso: result.lastUpdatedIso,
    sources: result.sources.filter((s) => s.status === 'active').map((s) => s.name),
  };
}
