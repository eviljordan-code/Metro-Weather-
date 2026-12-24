import { calculateConfidence } from './confidence-calculator.ts';
import type {
  Hemisphere,
  SeasonalIndicator,
  SeasonalWeatherSnapshot,
  SnowColdSnapshot,
  WinterAssessment,
  WinterStage,
} from './seasonal-types.ts';

const ICE_OR_SNOW_CODES = new Set([56, 57, 66, 67, 71, 73, 75, 77, 85, 86]);

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function findCurrentHourIndex(times: string[], currentIso: string): number {
  const hourPrefix = currentIso.slice(0, 13);
  const idx = times.findIndex((t) => t.startsWith(hourPrefix));
  return idx >= 0 ? idx : 0;
}

function parseLocalMonth(iso: string): number {
  const m = Number(iso.slice(5, 7));
  return Number.isFinite(m) && m >= 1 && m <= 12 ? m : 1;
}

export function detectHemisphere(latitude: number): Hemisphere {
  if (latitude >= 23.5) return 'northern';
  if (latitude <= -23.5) return 'southern';
  return 'tropical';
}

/**
 * Standard North American / Environment Canada wind chill index (°C).
 * Only physically defined for air temperature <= 10°C and wind >= 4.8 km/h.
 */
export function computeWindChillC(tempC: number, windSpeedKmh: number): number | null {
  if (!Number.isFinite(tempC) || !Number.isFinite(windSpeedKmh)) return null;
  if (tempC > 10 || windSpeedKmh < 4.8) return null;
  const vPow = Math.pow(windSpeedKmh, 0.16);
  const wc = 13.12 + 0.6215 * tempC - 11.37 * vPow + 0.3965 * tempC * vPow;
  return Math.round(wc * 10) / 10;
}

const STAGE_META: Record<WinterStage, { number: 0 | 1 | 2 | 3 | 4 | 5; label: string }> = {
  inactive: { number: 0, label: 'Inactive' },
  cooling_signals: { number: 1, label: 'Stage 1 · Cooling Signals' },
  approaching: { number: 2, label: 'Stage 2 · Winter Approaching' },
  active: { number: 3, label: 'Stage 3 · Winter Conditions Active' },
  severe_cold: { number: 4, label: 'Stage 4 · Severe Cold Conditions' },
  weakening: { number: 5, label: 'Stage 5 · Winter Weakening' },
};

export function evaluateWinter(weather: SeasonalWeatherSnapshot): WinterAssessment {
  const hemisphere = detectHemisphere(weather.latitude);
  const month = parseLocalMonth(weather.currentTimeIso);

  const isContextualWinterSeason =
    (hemisphere === 'northern' && (month === 12 || month === 1 || month === 2)) ||
    (hemisphere === 'southern' && (month === 6 || month === 7 || month === 8));

  const startIdx = findCurrentHourIndex(weather.hourly.time, weather.currentTimeIso);
  const temps72 = weather.hourly.temperatureC.slice(startIdx, startIdx + 72).filter(Number.isFinite);
  const tempsFirst48 = weather.hourly.temperatureC.slice(startIdx, startIdx + 48).filter(Number.isFinite);
  const tempsDays4to7 = weather.hourly.temperatureC.slice(startIdx + 72, startIdx + 168).filter(Number.isFinite);
  const codes72 = weather.hourly.weatherCode.slice(startIdx, startIdx + 72);
  const snow72 = weather.hourly.snowfallCm.slice(startIdx, startIdx + 72);
  const dailySnow = weather.daily.snowfallSumCm;

  const snowfallDataAvailable =
    weather.current.snowfallCm !== null ||
    snow72.some((v) => typeof v === 'number' && Number.isFinite(v)) ||
    dailySnow.some((v) => typeof v === 'number' && Number.isFinite(v));

  const snowfallNext72hCm = snowfallDataAvailable
    ? Math.round(
        snow72.reduce<number>((sum, v) => sum + (typeof v === 'number' && Number.isFinite(v) ? v : 0), 0) * 10
      ) / 10
    : null;
  const snowfall7dTotalCm = snowfallDataAvailable
    ? Math.round(
        dailySnow.reduce<number>((sum, v) => sum + (typeof v === 'number' && Number.isFinite(v) ? v : 0), 0) * 10
      ) / 10
    : null;
  const snowDaysCount = snowfallDataAvailable
    ? dailySnow.filter((v) => typeof v === 'number' && v >= 0.2).length
    : 0;

  const windChillC = computeWindChillC(weather.current.temperatureC, weather.current.windSpeedKmh);
  const freezingHoursNext72h = temps72.filter((t) => t <= 0).length;
  const icePrecipHoursNext72h = codes72.filter((c) => ICE_OR_SNOW_CODES.has(c)).length;

  const validMins = weather.daily.tempMinC.filter(Number.isFinite);
  const validMaxs = weather.daily.tempMaxC.filter(Number.isFinite);
  const freezingDaysCount = validMins.filter((t) => t <= 0).length;
  const frostRiskDaysCount = validMins.filter((t) => t <= 2).length;
  const coldDaysCount = validMaxs.filter((t) => t <= 6).length;
  const minTempNext7dC = validMins.length > 0 ? Math.min(...validMins) : null;
  const maxTempNext7dC = validMaxs.length > 0 ? Math.max(...validMaxs) : null;
  const avgTempFirst48hC = average(tempsFirst48);
  const avgTempDays4to7C = average(tempsDays4to7);

  const snowCold: SnowColdSnapshot = {
    snowfallDataAvailable,
    currentSnowfallCm: weather.current.snowfallCm,
    snowfallNext72hCm,
    snowfall7dTotalCm,
    snowDaysCount,
    windChillC,
    freezingHoursNext72h,
    freezingDaysCount,
    frostRiskDaysCount,
    icePrecipHoursNext72h,
  };

  // Tropical safeguard: avoid classifying tropical latitudes as traditional winter
  const isHighElevation = (weather.elevationMeters ?? 0) >= 1200;
  const isUnusualTropicalCold =
    hemisphere === 'tropical' &&
    ((!isHighElevation &&
      ((minTempNext7dC !== null && minTempNext7dC <= 13) || weather.current.temperatureC <= 15)) ||
      (isHighElevation && minTempNext7dC !== null && minTempNext7dC <= 4));

  const indicators: SeasonalIndicator[] = [];
  let supporting = 0;
  let opposing = 0;
  let unavailable = 0;

  if (hemisphere === 'tropical' && !isUnusualTropicalCold) {
    return {
      hemisphere,
      isContextualWinterSeason: false,
      isUnusualTropicalCold: false,
      stage: 'inactive',
      stageNumber: 0,
      stageLabel: STAGE_META.inactive.label,
      summary:
        'This tropical location does not experience traditional winter seasons, and no unusual cold spell appears in the 7-day forecast.',
      expectedWindow: 'Not applicable in tropical climate',
      expectedChanges: [],
      indicators: [
        {
          id: 'tropical_context',
          label: 'Hemisphere & climate zone',
          value: `Tropical (${weather.latitude.toFixed(1)}°)`,
          assessment: 'opposing',
          detail: 'Traditional meteorological winter does not apply at tropical latitudes.',
        },
        {
          id: 'temperature',
          label: 'Current & 7-day low',
          value: `${Math.round(weather.current.temperatureC)}°C now${minTempNext7dC !== null ? ` · ${Math.round(minTempNext7dC)}°C low` : ''}`,
          assessment: 'opposing',
          detail: 'Temperatures stay within a warm tropical range.',
        },
      ],
      confidence: calculateConfidence({
        dataCompletenessRatio: 1,
        supportingCount: 0,
        opposingCount: 2,
        unavailableCount: 0,
        hasPrimaryAuxiliaryFeed: true,
        auxiliaryFeedLabel: 'Temperature forecast series',
        hasForecastPersistence: true,
        totalHoursAvailable: weather.hourly.time.length,
      }),
      snowCold,
      observedMetrics: {
        currentTempC: Math.round(weather.current.temperatureC * 10) / 10,
        windChillC,
        minTempNext7dC,
        maxTempNext7dC,
        avgTempFirst48hC: avgTempFirst48hC !== null ? Math.round(avgTempFirst48hC * 10) / 10 : null,
        avgTempDays4to7C: avgTempDays4to7C !== null ? Math.round(avgTempDays4to7C * 10) / 10 : null,
        freezingDaysCount,
        coldDaysCount,
      },
      supportingSignals: 0,
      opposingSignals: 2,
    };
  }

  // 1. Current & 7-day temperature regime
  const effectiveMin = minTempNext7dC ?? weather.current.temperatureC;
  if (effectiveMin <= 0 || weather.current.temperatureC <= 3) {
    indicators.push({
      id: 'temperature',
      label: 'Air temperature',
      value: `${Math.round(weather.current.temperatureC)}°C now · ${Math.round(effectiveMin)}°C 7-day low`,
      assessment: 'supporting',
      detail: 'Near-freezing or sub-freezing temperatures are observed or forecast.',
    });
    supporting += 1;
  } else if (effectiveMin <= 7 || weather.current.temperatureC <= 10 || isUnusualTropicalCold) {
    indicators.push({
      id: 'temperature',
      label: 'Air temperature',
      value: `${Math.round(weather.current.temperatureC)}°C now · ${Math.round(effectiveMin)}°C 7-day low`,
      assessment: 'neutral',
      detail: isUnusualTropicalCold
        ? 'Cooler than typical tropical norms — flagged as an unusual cold spell rather than traditional winter.'
        : 'Cool conditions are present, though temperatures mostly remain above freezing.',
    });
  } else {
    indicators.push({
      id: 'temperature',
      label: 'Air temperature',
      value: `${Math.round(weather.current.temperatureC)}°C now · ${Math.round(effectiveMin)}°C 7-day low`,
      assessment: 'opposing',
      detail: 'Temperatures remain mild to warm throughout the forecast period.',
    });
    opposing += 1;
  }

  // 2. Wind chill
  if (windChillC !== null) {
    indicators.push({
      id: 'wind_chill',
      label: 'Wind chill',
      value: `${windChillC.toFixed(1)}°C`,
      assessment: windChillC <= 0 ? 'supporting' : 'neutral',
      detail:
        windChillC <= -15
          ? 'Severe wind chill can make exposed outdoor conditions hazardous.'
          : windChillC <= 0
            ? 'Wind lowers the perceived temperature to freezing or below.'
            : 'Wind makes the cool air feel noticeably sharper.',
    });
    if (windChillC <= 0) supporting += 1;
  } else {
    indicators.push({
      id: 'wind_chill',
      label: 'Wind chill',
      value: 'Not active',
      assessment: 'opposing',
      detail: 'Air temperature is above 10°C or wind is calm, so wind chill is not applicable.',
    });
    opposing += 1;
  }

  // 3. Freezing & frost persistence
  if (freezingDaysCount > 0 || freezingHoursNext72h > 0) {
    indicators.push({
      id: 'freezing',
      label: 'Freezing & frost risk',
      value: `${freezingHoursNext72h}h ≤ 0°C (72h) · ${freezingDaysCount} freezing day${freezingDaysCount === 1 ? '' : 's'}`,
      assessment: 'supporting',
      detail: 'Sub-freezing hours elevate frost, black-ice, and cold-exposure risks.',
    });
    supporting += 1;
  } else if (frostRiskDaysCount > 0) {
    indicators.push({
      id: 'freezing',
      label: 'Freezing & frost risk',
      value: `${frostRiskDaysCount} day${frostRiskDaysCount === 1 ? '' : 's'} with lows ≤ 2°C`,
      assessment: 'supporting',
      detail: 'Near-freezing overnight lows bring localized ground frost potential.',
    });
    supporting += 1;
  } else {
    indicators.push({
      id: 'freezing',
      label: 'Freezing & frost risk',
      value: 'None forecast',
      assessment: 'opposing',
      detail: 'Overnight temperatures stay safely above frost thresholds.',
    });
    opposing += 1;
  }

  // 4. Snowfall & icy precipitation
  if (!snowfallDataAvailable) {
    unavailable += 1;
    indicators.push({
      id: 'snowfall',
      label: 'Snow & ice precipitation',
      value: 'Unavailable',
      assessment: 'unavailable',
      detail: 'Snowfall forecast data is not available in this snapshot.',
    });
  } else if ((snowfallNext72hCm ?? 0) >= 0.2 || icePrecipHoursNext72h > 0 || (snowfall7dTotalCm ?? 0) >= 0.5) {
    indicators.push({
      id: 'snowfall',
      label: 'Snow & ice precipitation',
      value: `${snowfallNext72hCm ?? 0} cm (72h) · ${snowfall7dTotalCm ?? 0} cm (7d)`,
      assessment: 'supporting',
      detail:
        icePrecipHoursNext72h > 0
          ? `Snow or freezing precipitation codes appear in ${icePrecipHoursNext72h} forecast hour${icePrecipHoursNext72h === 1 ? '' : 's'}.`
          : 'Light to moderate snowfall accumulation appears in the 7-day forecast.',
    });
    supporting += 1;
  } else {
    indicators.push({
      id: 'snowfall',
      label: 'Snow & ice precipitation',
      value: '0 cm forecast',
      assessment: 'opposing',
      detail: 'No snowfall or freezing precipitation is indicated over the next 7 days.',
    });
    opposing += 1;
  }

  // 5. Cold trend & persistence
  const tempTrendDelta =
    avgTempFirst48hC !== null && avgTempDays4to7C !== null
      ? Math.round((avgTempDays4to7C - avgTempFirst48hC) * 10) / 10
      : null;

  if (tempTrendDelta !== null) {
    if (tempTrendDelta <= -2.5) {
      indicators.push({
        id: 'trend',
        label: '7-day temperature trend',
        value: `${tempTrendDelta.toFixed(1)}°C cooler late week`,
        assessment: 'supporting',
        detail: 'Forecast indicates a cooling trend over days 4–7 compared with the next 48 hours.',
      });
      supporting += 1;
    } else if (tempTrendDelta >= 3.5) {
      indicators.push({
        id: 'trend',
        label: '7-day temperature trend',
        value: `+${tempTrendDelta.toFixed(1)}°C milder late week`,
        assessment: 'opposing',
        detail: 'Forecast points toward milder temperatures later in the week.',
      });
      opposing += 1;
    } else {
      indicators.push({
        id: 'trend',
        label: '7-day temperature trend',
        value: `${tempTrendDelta >= 0 ? '+' : ''}${tempTrendDelta.toFixed(1)}°C change`,
        assessment: 'neutral',
        detail: 'Temperatures stay relatively steady across the upcoming week.',
      });
    }
  }

  // 6. Seasonal hemisphere context (context only, never sole trigger!)
  indicators.push({
    id: 'hemisphere_context',
    label: 'Seasonal context',
    value:
      hemisphere === 'northern'
        ? isContextualWinterSeason
          ? 'Northern Hemisphere winter window'
          : 'Outside core NH winter months'
        : hemisphere === 'southern'
          ? isContextualWinterSeason
            ? 'Southern Hemisphere winter window'
            : 'Outside core SH winter months'
          : 'Tropical latitude',
    assessment: isContextualWinterSeason ? 'neutral' : 'opposing',
    detail:
      'Hemisphere season is used strictly as background context alongside real temperature, wind chill, frost, and snowfall data.',
  });

  // Classify stage from combined physical evidence
  const hasSevereCold =
    (windChillC !== null && windChillC <= -15) ||
    (minTempNext7dC !== null && minTempNext7dC <= -12) ||
    ((snowfallNext72hCm ?? 0) >= 10 && (minTempNext7dC ?? 0) <= -2);

  const isColdNowOrSoon =
    weather.current.temperatureC <= 5 || (avgTempFirst48hC ?? 10) <= 3;

  const hasActiveWinter =
    (isColdNowOrSoon && freezingHoursNext72h >= 8 && weather.current.temperatureC <= 4) ||
    (isColdNowOrSoon && freezingDaysCount >= 3) ||
    ((snowfallNext72hCm ?? 0) >= 1.5 && (minTempNext7dC ?? 5) <= 1 && isColdNowOrSoon) ||
    ((avgTempFirst48hC ?? 10) <= 2 && (freezingHoursNext72h >= 6 || icePrecipHoursNext72h >= 2));

  const isWarmingSignificantly = tempTrendDelta !== null && tempTrendDelta >= 4;

  let stage: WinterStage;
  if (isUnusualTropicalCold) {
    stage = 'cooling_signals';
  } else if (hasSevereCold) {
    stage = 'severe_cold';
  } else if (hasActiveWinter && isWarmingSignificantly && (snowfallNext72hCm ?? 0) < 2) {
    stage = 'weakening';
  } else if (hasActiveWinter) {
    stage = 'active';
  } else if (
    freezingDaysCount >= 3 ||
    ((avgTempDays4to7C ?? 10) <= 2.5 && (tempTrendDelta ?? 0) <= -2.5) ||
    (freezingDaysCount >= 1 && (avgTempFirst48hC ?? 10) > 2.5 && (tempTrendDelta ?? 0) <= -2) ||
    (snowfallNext72hCm ?? 0) >= 0.5 ||
    (frostRiskDaysCount >= 2 && (tempTrendDelta ?? 0) <= -1.5)
  ) {
    stage = 'approaching';
  } else if (
    freezingDaysCount >= 1 ||
    frostRiskDaysCount >= 1 ||
    (weather.current.temperatureC <= 8 && (tempTrendDelta ?? 0) <= -1.5) ||
    (isContextualWinterSeason && weather.current.temperatureC <= 7 && (minTempNext7dC ?? 10) <= 4)
  ) {
    stage = 'cooling_signals';
  } else {
    stage = 'inactive';
  }

  const expectedWindowByStage: Record<WinterStage, string> = {
    severe_cold: 'Currently severe across the next several days',
    active: 'Currently active across the current forecast period',
    weakening: 'Cold conditions easing within the next several days',
    approaching: 'Expected within the next several days',
    cooling_signals: isUnusualTropicalCold
      ? 'Brief cooler spell over the next several days'
      : 'Possible deepening within the next 1–2 weeks',
    inactive: 'No clear winter cold signal in the current 7-day forecast',
  };

  const summaryByStage: Record<WinterStage, string> = {
    severe_cold:
      'Sub-freezing temperatures, biting wind chill, or heavy snow signals point to severe winter cold conditions.',
    active:
      'Persistent freezing temperatures, wind chill, frost risk, or snowfall indicate active winter conditions.',
    weakening:
      'Winter conditions are still present, but the forecast points to a noticeable warming trend over the coming days.',
    approaching:
      'Cooling temperatures, upcoming freezing nights, or light snow signals suggest winter conditions are building.',
    cooling_signals: isUnusualTropicalCold
      ? 'Forecast lows are cooler than typical tropical norms. This is flagged as an unusual cold spell, not traditional winter.'
      : 'Cooler air or overnight frost risk appears in the forecast, though full winter conditions are not firmly locked in.',
    inactive: isContextualWinterSeason
      ? 'Despite the calendar window, temperatures remain mild without sustained freezing, frost, or snowfall.'
      : 'Current temperatures and 7-day outlook show no significant winter cold conditions.',
  };

  const expectedChanges: string[] = [];
  if (stage === 'severe_cold') {
    expectedChanges.push('Very low wind chill values increase risk of frostbite and icy roads.');
    if ((snowfallNext72hCm ?? 0) > 0) {
      expectedChanges.push(`Around ${snowfallNext72hCm} cm of snowfall forecast over the next 72 hours.`);
    }
    expectedChanges.push('Sustained below-freezing days may affect pipes, transit, and outdoor plans.');
  } else if (stage === 'active') {
    if (freezingDaysCount > 0) {
      expectedChanges.push(`${freezingDaysCount} day${freezingDaysCount === 1 ? '' : 's'} with freezing lows in the 7-day outlook.`);
    }
    if ((snowfallNext72hCm ?? 0) >= 0.2) {
      expectedChanges.push(`Snowfall around ${snowfallNext72hCm} cm possible in the next 72 hours.`);
    }
    if (windChillC !== null && windChillC <= 0) {
      expectedChanges.push(`Wind makes temperatures feel closer to ${windChillC.toFixed(0)}°C outdoors.`);
    }
  } else if (stage === 'approaching') {
    expectedChanges.push('Colder nights and increasing frost or slick-surface risk ahead.');
    if ((snowfall7dTotalCm ?? 0) >= 0.2) {
      expectedChanges.push(`Light snow totaling near ${snowfall7dTotalCm} cm may appear during the next 7 days.`);
    }
  } else if (stage === 'weakening') {
    expectedChanges.push('Daytime highs and overnight lows gradually moderate later in the week.');
  } else if (stage === 'cooling_signals') {
    expectedChanges.push(
      isUnusualTropicalCold
        ? 'Light extra layers may feel comfortable during early morning hours.'
        : 'Chilly mornings with localized frost possible where skies clear overnight.'
    );
  } else {
    expectedChanges.push('Mild conditions dominate the 7-day outlook with no freezing or snow alerts.');
  }

  const dataCompletenessRatio =
    (temps72.length >= 48 ? 0.4 : 0.2) +
    (weather.daily.tempMinC.length >= 5 ? 0.3 : 0.15) +
    (snowfallDataAvailable ? 0.3 : 0);

  const confidence = calculateConfidence({
    dataCompletenessRatio,
    supportingCount: supporting,
    opposingCount: opposing,
    unavailableCount: unavailable,
    hasPrimaryAuxiliaryFeed: snowfallDataAvailable,
    auxiliaryFeedLabel: 'Snowfall forecast series',
    hasForecastPersistence: freezingDaysCount >= 2 || (tempTrendDelta !== null && Math.abs(tempTrendDelta) >= 2.5),
    totalHoursAvailable: weather.hourly.time.length,
    isBorderlineRegion: isUnusualTropicalCold,
  });

  const meta = STAGE_META[stage];

  return {
    hemisphere,
    isContextualWinterSeason,
    isUnusualTropicalCold,
    stage,
    stageNumber: meta.number,
    stageLabel: meta.label,
    summary: summaryByStage[stage],
    expectedWindow: expectedWindowByStage[stage],
    expectedChanges,
    indicators,
    confidence,
    snowCold,
    observedMetrics: {
      currentTempC: Math.round(weather.current.temperatureC * 10) / 10,
      windChillC,
      minTempNext7dC,
      maxTempNext7dC,
      avgTempFirst48hC: avgTempFirst48hC !== null ? Math.round(avgTempFirst48hC * 10) / 10 : null,
      avgTempDays4to7C: avgTempDays4to7C !== null ? Math.round(avgTempDays4to7C * 10) / 10 : null,
      freezingDaysCount,
      coldDaysCount,
    },
    supportingSignals: supporting,
    opposingSignals: opposing,
  };
}
