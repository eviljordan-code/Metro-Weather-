import { calculateConfidence } from './confidence-calculator.ts';
import type {
  DustAerosolSnapshot,
  HarmattanAssessment,
  HarmattanStage,
  SeasonalIndicator,
  SeasonalWeatherSnapshot,
} from './seasonal-types.ts';

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function findCurrentHourIndex(times: string[], currentIso: string): number {
  const hourPrefix = currentIso.slice(0, 13);
  const idx = times.findIndex((t) => t.startsWith(hourPrefix));
  return idx >= 0 ? idx : 0;
}

/**
 * Checks whether coordinates fall inside the West African Harmattan belt.
 * Distinguishes Sahel/inland, savanna, and coastal West Africa so humidity
 * and dust thresholds reflect real geographic baselines.
 */
function classifyWestAfricaRegion(lat: number, lng: number): HarmattanAssessment['subRegion'] {
  const inLonBounds = lng >= -18 && lng <= 16.5;
  const inLatBounds = lat >= 3.5 && lat <= 24.5;
  if (!inLatBounds || !inLonBounds) return 'outside_region';
  if (lat >= 11.2) return 'sahel_inland';
  if (lat >= 7.8) return 'savanna';
  return 'coastal_west_africa';
}

function isNorthEasterlyWind(deg: number): boolean {
  // Continental trade sector bringing Saharan air into West Africa (NNE through E-ENE)
  const norm = ((deg % 360) + 360) % 360;
  return norm >= 20 && norm <= 98;
}

function parseLocalMonth(iso: string): number {
  const m = Number(iso.slice(5, 7));
  return Number.isFinite(m) && m >= 1 && m <= 12 ? m : 1;
}

const STAGE_META: Record<HarmattanStage, { number: 1 | 2 | 3 | 4 | 5; label: string }> = {
  early_signals: { number: 1, label: 'Stage 1 · Early Signals' },
  possible_onset: { number: 2, label: 'Stage 2 · Possible Onset' },
  active: { number: 3, label: 'Stage 3 · Active Harmattan' },
  weakening: { number: 4, label: 'Stage 4 · Weakening' },
  inactive: { number: 5, label: 'Stage 5 · Inactive' },
};

export function evaluateHarmattan(
  weather: SeasonalWeatherSnapshot,
  dust: DustAerosolSnapshot
): HarmattanAssessment {
  const subRegion = classifyWestAfricaRegion(weather.latitude, weather.longitude);
  const inMonitoringRegion = subRegion !== 'outside_region';

  if (!inMonitoringRegion) {
    return {
      inMonitoringRegion: false,
      subRegion,
      stage: 'inactive',
      stageNumber: 5,
      stageLabel: STAGE_META.inactive.label,
      summary: 'This location is outside the West African Harmattan monitoring region.',
      expectedWindow: 'Not applicable for this region',
      expectedChanges: [],
      indicators: [],
      confidence: calculateConfidence({
        dataCompletenessRatio: 1,
        supportingCount: 0,
        opposingCount: 0,
        unavailableCount: 0,
        hasPrimaryAuxiliaryFeed: true,
        auxiliaryFeedLabel: 'Geographic scope check',
        hasForecastPersistence: false,
        totalHoursAvailable: weather.hourly.time.length,
      }),
      observedMetrics: {
        neWindShareNext72hPercent: 0,
        avgHumidityNext48hPercent: weather.current.relativeHumidity,
        minHumidityNext48hPercent: weather.current.relativeHumidity,
        dewPointDepressionC:
          weather.current.dewPointC !== null
            ? Math.round((weather.current.temperatureC - weather.current.dewPointC) * 10) / 10
            : null,
        diurnalRangeC: null,
        pressureHpa: weather.current.pressureHpa,
        visibilityKm:
          weather.current.visibilityMeters !== null
            ? Math.round((weather.current.visibilityMeters / 1000) * 10) / 10
            : null,
      },
      supportingSignals: 0,
      opposingSignals: 0,
      hasDustData: dust.available,
    };
  }

  const startIdx = findCurrentHourIndex(weather.hourly.time, weather.currentTimeIso);
  const next48 = {
    rh: weather.hourly.relativeHumidity.slice(startIdx, startIdx + 48).filter(Number.isFinite),
    windDir: weather.hourly.windDirectionDeg
      .slice(startIdx, startIdx + 48)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v)),
    windSpd: weather.hourly.windSpeedKmh.slice(startIdx, startIdx + 48).filter(Number.isFinite),
    vis: weather.hourly.visibilityMeters
      .slice(startIdx, startIdx + 48)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v)),
    temp: weather.hourly.temperatureC.slice(startIdx, startIdx + 48).filter(Number.isFinite),
  };
  const next72WindDir = weather.hourly.windDirectionDeg
    .slice(startIdx, startIdx + 72)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const laterRh = weather.hourly.relativeHumidity
    .slice(startIdx + 48, startIdx + 120)
    .filter(Number.isFinite);
  const laterWindDir = weather.hourly.windDirectionDeg
    .slice(startIdx + 48, startIdx + 120)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const neCount72 = next72WindDir.filter(isNorthEasterlyWind).length;
  const neShare72 = next72WindDir.length > 0 ? Math.round((neCount72 / next72WindDir.length) * 100) : 0;
  const neCountLater = laterWindDir.filter(isNorthEasterlyWind).length;
  const neShareLater = laterWindDir.length > 0 ? Math.round((neCountLater / laterWindDir.length) * 100) : 0;
  const currentIsNE = isNorthEasterlyWind(weather.current.windDirectionDeg);

  const avgRh48 = average(next48.rh) ?? weather.current.relativeHumidity;
  const minRh48 = next48.rh.length > 0 ? Math.min(...next48.rh) : weather.current.relativeHumidity;
  const avgRhLater = average(laterRh);
  const avgWind48 = average(next48.windSpd) ?? weather.current.windSpeedKmh;

  const dewPointDepression =
    weather.current.dewPointC !== null
      ? Math.round((weather.current.temperatureC - weather.current.dewPointC) * 10) / 10
      : null;

  const visibilityKm =
    weather.current.visibilityMeters !== null
      ? Math.round((weather.current.visibilityMeters / 1000) * 10) / 10
      : null;
  const minVisKm48 =
    next48.vis.length > 0 ? Math.round((Math.min(...next48.vis) / 1000) * 10) / 10 : visibilityKm;

  const diurnalRanges = weather.daily.tempMaxC
    .slice(0, 5)
    .map((hi, i) => {
      const lo = weather.daily.tempMinC[i];
      return Number.isFinite(hi) && Number.isFinite(lo) ? hi - lo : null;
    })
    .filter((v): v is number => v !== null);
  const avgDiurnalRange = average(diurnalRanges);

  const rainSumNext72 = weather.daily.precipSumMm
    .slice(0, 3)
    .reduce<number>((sum, v) => sum + (typeof v === 'number' && Number.isFinite(v) ? v : 0), 0);

  // Calibrated sub-region dry-air thresholds
  const dryThresholdAvg =
    subRegion === 'sahel_inland' ? 32 : subRegion === 'savanna' ? 46 : 64;
  const dryThresholdMin =
    subRegion === 'sahel_inland' ? 22 : subRegion === 'savanna' ? 32 : 44;
  const strongDryThresholdMin =
    subRegion === 'sahel_inland' ? 16 : subRegion === 'savanna' ? 24 : 36;
  const diurnalThreshold =
    subRegion === 'sahel_inland' ? 12 : subRegion === 'savanna' ? 10 : 7;

  // Regional seasonal context (broad context only — never sole trigger)
  const localMonth = parseLocalMonth(weather.currentTimeIso);
  const inBroadHarmattanWindow = localMonth === 11 || localMonth === 12 || localMonth <= 3;

  const indicators: SeasonalIndicator[] = [];
  let supporting = 0;
  let opposing = 0;
  let unavailable = 0;
  let weightedScore = 0;

  // 1. Wind direction (NE continental flow)
  if (neShare72 >= 50 || (currentIsNE && neShare72 >= 35)) {
    indicators.push({
      id: 'wind_direction',
      label: 'Northeasterly trade winds',
      value: `${Math.round(weather.current.windDirectionDeg)}° now · ${neShare72}% NE over 72h`,
      assessment: 'supporting',
      detail: 'Sustained northeasterly continental flow favors dry air moving south from the Sahara.',
    });
    supporting += 1;
    weightedScore += neShare72 >= 65 ? 2 : 1.5;
  } else if (neShare72 >= 25 || currentIsNE) {
    indicators.push({
      id: 'wind_direction',
      label: 'Northeasterly trade winds',
      value: `${Math.round(weather.current.windDirectionDeg)}° now · ${neShare72}% NE over 72h`,
      assessment: 'neutral',
      detail: 'Brief or shifting northeasterly winds are present, though not fully persistent yet.',
    });
    weightedScore += 0.5;
  } else {
    indicators.push({
      id: 'wind_direction',
      label: 'Northeasterly trade winds',
      value: `${Math.round(weather.current.windDirectionDeg)}° now · ${neShare72}% NE over 72h`,
      assessment: 'opposing',
      detail: 'Winds are mostly outside the northeasterly sector, limiting dry continental transport.',
    });
    opposing += 1;
  }

  // 2. Dry air / relative humidity persistence
  if (avgRh48 <= dryThresholdAvg || minRh48 <= strongDryThresholdMin) {
    indicators.push({
      id: 'humidity',
      label: 'Dry-air persistence',
      value: `${Math.round(weather.current.relativeHumidity)}% now · ${Math.round(avgRh48)}% 48h avg`,
      assessment: 'supporting',
      detail:
        subRegion === 'coastal_west_africa'
          ? 'Humidity is unusually low for the coastal zone, pointing to drier continental air.'
          : 'Persistent low humidity aligns strongly with dry Harmattan air.',
    });
    supporting += 1;
    weightedScore += minRh48 <= strongDryThresholdMin ? 2.5 : 1.5;
  } else if (minRh48 <= dryThresholdMin || (dewPointDepression !== null && dewPointDepression >= 10)) {
    indicators.push({
      id: 'humidity',
      label: 'Dry-air persistence',
      value: `${Math.round(weather.current.relativeHumidity)}% now · ${Math.round(minRh48)}% 48h low`,
      assessment: 'neutral',
      detail: 'Afternoon air turns moderately dry, though moisture still recovers at times.',
    });
    weightedScore += 0.75;
  } else {
    indicators.push({
      id: 'humidity',
      label: 'Dry-air persistence',
      value: `${Math.round(weather.current.relativeHumidity)}% now · ${Math.round(avgRh48)}% 48h avg`,
      assessment: 'opposing',
      detail: 'Humidity remains relatively moist for this sub-region.',
    });
    opposing += 1;
  }

  // 3. Dust & aerosols (Copernicus CAMS via Open-Meteo Air Quality)
  let strongDustConfirmed = false;
  let moderateDustConfirmed = false;
  if (dust.available) {
    const dustVal = dust.currentDustUgm3;
    const peakDust = dust.peakDustNext72hUgm3;
    const aod = dust.currentAod;
    const pm10 = dust.currentPm10Ugm3;

    const parts: string[] = [];
    if (dustVal !== null) parts.push(`${Math.round(dustVal)} μg/m³ dust`);
    if (pm10 !== null) parts.push(`${Math.round(pm10)} μg/m³ PM10`);
    if (aod !== null) parts.push(`AOD ${aod.toFixed(2)}`);

    const isStrong =
      (dustVal !== null && dustVal >= 100) ||
      (peakDust !== null && peakDust >= 160) ||
      (aod !== null && aod >= 0.45) ||
      (pm10 !== null && pm10 >= 90);
    const isModerate =
      (dustVal !== null && dustVal >= 40) ||
      (peakDust !== null && peakDust >= 70) ||
      (aod !== null && aod >= 0.28) ||
      (pm10 !== null && pm10 >= 50);

    if (isStrong) {
      strongDustConfirmed = true;
      moderateDustConfirmed = true;
      indicators.push({
        id: 'dust_aerosol',
        label: 'Dust & aerosols (CAMS)',
        value: parts.length > 0 ? parts.join(' · ') : 'Elevated dust forecast',
        assessment: 'supporting',
        detail: `Atmospheric dust and particulate levels are elevated (${dust.dustTrend} trend over next 72h).`,
      });
      supporting += 1;
      weightedScore += 2.5;
    } else if (isModerate) {
      moderateDustConfirmed = true;
      indicators.push({
        id: 'dust_aerosol',
        label: 'Dust & aerosols (CAMS)',
        value: parts.length > 0 ? parts.join(' · ') : 'Moderate dust signal',
        assessment: 'supporting',
        detail: `Moderate suspended dust is detected (${dust.dustTrend} trend over next 72h).`,
      });
      supporting += 1;
      weightedScore += 1.5;
    } else {
      indicators.push({
        id: 'dust_aerosol',
        label: 'Dust & aerosols (CAMS)',
        value: parts.length > 0 ? parts.join(' · ') : 'Low dust readings',
        assessment: 'opposing',
        detail: 'Observed and forecast CAMS dust/aerosol readings remain low.',
      });
      opposing += 1;
    }
  } else {
    unavailable += 1;
    indicators.push({
      id: 'dust_aerosol',
      label: 'Dust & aerosols (CAMS)',
      value: 'Unavailable',
      assessment: 'unavailable',
      detail: 'Dust monitoring data is currently unavailable.',
    });
  }

  // 4. Visibility / haze signal
  if (visibilityKm === null && minVisKm48 === null) {
    unavailable += 1;
    indicators.push({
      id: 'visibility',
      label: 'Visibility & haze',
      value: 'Unavailable',
      assessment: 'unavailable',
      detail: 'Visibility forecast data is currently unavailable.',
    });
  } else {
    const checkVis = minVisKm48 ?? visibilityKm ?? 20;
    const isDryHaze = checkVis <= 8 && minRh48 <= dryThresholdAvg + 10;
    if (isDryHaze) {
      indicators.push({
        id: 'visibility',
        label: 'Visibility & haze',
        value: `${visibilityKm !== null ? `${visibilityKm} km now` : 'Forecast'} · ${checkVis} km low`,
        assessment: 'supporting',
        detail: 'Reduced visibility paired with dry air suggests hazy or dusty conditions.',
      });
      supporting += 1;
      weightedScore += checkVis <= 5 ? 1.5 : 1;
    } else {
      indicators.push({
        id: 'visibility',
        label: 'Visibility & haze',
        value: visibilityKm !== null ? `${visibilityKm} km now` : `${checkVis} km min`,
        assessment: 'neutral',
        detail:
          checkVis <= 8
            ? 'Lower visibility is present, though elevated humidity points more toward mist than dry dust haze.'
            : 'Visibility remains relatively clear without strong dust-haze reduction.',
      });
    }
  }

  // 5. Wind speed & transport energy
  if (avgWind48 >= 11) {
    indicators.push({
      id: 'wind_speed',
      label: 'Wind strength',
      value: `${Math.round(weather.current.windSpeedKmh)} km/h now · ${Math.round(avgWind48)} km/h avg`,
      assessment: currentIsNE || neShare72 >= 40 ? 'supporting' : 'neutral',
      detail:
        currentIsNE || neShare72 >= 40
          ? 'Steady wind speeds are strong enough to keep dry air and dust moving.'
          : 'Moderate wind is present, though direction is not consistently northeasterly.',
    });
    if (currentIsNE || neShare72 >= 40) {
      supporting += 1;
      weightedScore += 0.75;
    }
  } else {
    indicators.push({
      id: 'wind_speed',
      label: 'Wind strength',
      value: `${Math.round(weather.current.windSpeedKmh)} km/h now · ${Math.round(avgWind48)} km/h avg`,
      assessment: 'neutral',
      detail: 'Light winds limit fresh dust pickup, though suspended haze can still linger.',
    });
  }

  // 6. Atmospheric pressure & dry stability
  if (weather.current.pressureHpa === null) {
    unavailable += 1;
    indicators.push({
      id: 'pressure',
      label: 'Surface pressure',
      value: 'Unavailable',
      assessment: 'unavailable',
      detail: 'Sea-level pressure data is unavailable.',
    });
  } else {
    const p = weather.current.pressureHpa;
    const isStableDry = p >= 1011 && rainSumNext72 < 2;
    indicators.push({
      id: 'pressure',
      label: 'Surface pressure',
      value: `${Math.round(p)} hPa`,
      assessment: isStableDry ? 'supporting' : rainSumNext72 >= 10 ? 'opposing' : 'neutral',
      detail: isStableDry
        ? 'Stable pressure with minimal rainfall supports dry outflow persistence.'
        : rainSumNext72 >= 10
          ? 'Notable rainfall in the forecast opposes sustained dry Harmattan conditions.'
          : 'Pressure pattern is near neutral for regional dust transport.',
    });
    if (isStableDry) {
      supporting += 1;
      weightedScore += 0.5;
    } else if (rainSumNext72 >= 10) {
      opposing += 1;
      weightedScore -= 1;
    }
  }

  // 7. Diurnal temperature range (dry radiational cooling at night)
  if (avgDiurnalRange !== null) {
    const largeSwing = avgDiurnalRange >= diurnalThreshold;
    indicators.push({
      id: 'diurnal_range',
      label: 'Day-night temperature swing',
      value: `${Math.round(avgDiurnalRange)}°C average swing`,
      assessment: largeSwing ? 'supporting' : 'neutral',
      detail: largeSwing
        ? 'Cooler nights relative to warm afternoons are typical of dry Harmattan air.'
        : 'Day-night temperature difference is modest, consistent with higher moisture or cloud cover.',
    });
    if (largeSwing) {
      supporting += 1;
      weightedScore += 0.5;
    }
  }

  // Guardrail: never declare Harmattan active from NE wind alone or calendar alone
  const hasDrySupport = avgRh48 <= dryThresholdAvg || minRh48 <= dryThresholdMin;
  const hasDustOrStrongDry = strongDustConfirmed || (moderateDustConfirmed && hasDrySupport);
  const easingLater =
    (avgRhLater !== null && avgRhLater - avgRh48 >= 10) ||
    (neShare72 >= 50 && neShareLater < 30 && laterWindDir.length >= 12) ||
    dust.dustTrend === 'easing';

  let stage: HarmattanStage;
  if (
    supporting >= 4 &&
    (neShare72 >= 45 || strongDustConfirmed) &&
    (hasDustOrStrongDry || (hasDrySupport && weightedScore >= 5.5))
  ) {
    stage = easingLater && !strongDustConfirmed ? 'weakening' : 'active';
  } else if (
    (strongDustConfirmed && neShare72 >= 30) ||
    (supporting >= 3 && hasDrySupport && (neShare72 >= 40 || moderateDustConfirmed))
  ) {
    stage = easingLater && !inBroadHarmattanWindow ? 'weakening' : 'possible_onset';
  } else if (
    weightedScore >= 2.25 &&
    supporting >= 2 &&
    (hasDrySupport || moderateDustConfirmed || (neShare72 >= 45 && rainSumNext72 < 2))
  ) {
    stage = 'early_signals';
  } else {
    stage = 'inactive';
  }

  // Edge case: active dust/dryness currently dropping sharply over days 3–5
  if (stage === 'active' && dust.dustTrend === 'easing' && avgRhLater !== null && avgRhLater - avgRh48 >= 8) {
    stage = 'weakening';
  }

  const expectedWindowByStage: Record<HarmattanStage, string> = {
    active: 'Currently active across the next several days',
    weakening: 'Gradually easing over the next several days',
    possible_onset: 'Expected within the next several days',
    early_signals: 'Possible within the next 1–2 weeks if dry winds persist',
    inactive: 'No clear onset signal in the current 7-day forecast',
  };

  const regionName =
    subRegion === 'sahel_inland'
      ? 'inland West Africa'
      : subRegion === 'savanna'
        ? 'the savanna belt'
        : 'coastal West Africa';

  const summaryByStage: Record<HarmattanStage, string> = {
    active: dust.available
      ? `Dry northeasterly air and elevated dust signals point to active Harmattan conditions over ${regionName}.`
      : `Persistent dry air and northeasterly winds indicate active Harmattan conditions over ${regionName}. Dust monitoring data is currently unavailable.`,
    weakening: `Harmattan indicators remain present over ${regionName}, but rising humidity or shifting winds suggest conditions may ease soon.`,
    possible_onset: dust.available
      ? `Strengthening dry winds and rising dust readings suggest Harmattan conditions may settle into ${regionName}.`
      : `Dryer air and northeasterly winds indicate possible Harmattan onset over ${regionName}. Dust monitoring data is currently unavailable.`,
    early_signals: `Early dry-season signals are appearing over ${regionName}, though conditions are not yet strongly established.`,
    inactive: `Current wind, humidity, and atmospheric readings show no active Harmattan pattern over ${regionName}.`,
  };

  const expectedChanges: string[] = [];
  if (stage === 'active' || stage === 'possible_onset') {
    if (dust.available && (dust.peakDustNext72hUgm3 ?? 0) >= 60) {
      expectedChanges.push('Hazy skies and reduced visibility during peak dusty hours.');
    }
    expectedChanges.push('Drier air that may cause dry skin, lips, and cooler early mornings.');
    if (dust.dustTrend === 'rising') {
      expectedChanges.push('CAMS forecast indicates dust levels may increase further over the next 72 hours.');
    }
  } else if (stage === 'weakening') {
    expectedChanges.push('Gradual improvement in air moisture and clearing haze as winds shift.');
    expectedChanges.push('Softer night-to-day temperature contrast compared with peak Harmattan.');
  } else if (stage === 'early_signals') {
    expectedChanges.push('Occasional dry afternoons or cooler nights if northeasterly winds persist.');
    expectedChanges.push('Monitor dust and humidity trends over the coming days for confirmation.');
  } else {
    expectedChanges.push('Typical humid or variable conditions without persistent Saharan dust outflow.');
  }

  const dataCompletenessRatio = Math.max(
    0,
    Math.min(
      1,
      (weather.current.pressureHpa !== null ? 0.2 : 0) +
        (weather.current.dewPointC !== null ? 0.2 : 0) +
        (weather.current.visibilityMeters !== null ? 0.2 : 0) +
        (next72WindDir.length >= 48 ? 0.2 : 0.1) +
        (dust.available ? 0.2 : 0)
    )
  );

  const confidence = calculateConfidence({
    dataCompletenessRatio,
    supportingCount: supporting,
    opposingCount: opposing,
    unavailableCount: unavailable,
    hasPrimaryAuxiliaryFeed: dust.available,
    auxiliaryFeedLabel: 'CAMS dust and aerosol feed',
    hasForecastPersistence: neShare72 >= 45 || (avgRh48 <= dryThresholdAvg && minRh48 <= dryThresholdMin),
    totalHoursAvailable: weather.hourly.time.length,
    isBorderlineRegion: subRegion === 'coastal_west_africa' && stage !== 'inactive',
  });

  const meta = STAGE_META[stage];

  return {
    inMonitoringRegion: true,
    subRegion,
    stage,
    stageNumber: meta.number,
    stageLabel: meta.label,
    summary: summaryByStage[stage],
    expectedWindow: expectedWindowByStage[stage],
    expectedChanges,
    indicators,
    confidence,
    observedMetrics: {
      neWindShareNext72hPercent: neShare72,
      avgHumidityNext48hPercent: Math.round(avgRh48),
      minHumidityNext48hPercent: Math.round(minRh48),
      dewPointDepressionC: dewPointDepression,
      diurnalRangeC: avgDiurnalRange !== null ? Math.round(avgDiurnalRange * 10) / 10 : null,
      pressureHpa: weather.current.pressureHpa !== null ? Math.round(weather.current.pressureHpa) : null,
      visibilityKm,
    },
    supportingSignals: supporting,
    opposingSignals: opposing,
    hasDustData: dust.available,
  };
}
