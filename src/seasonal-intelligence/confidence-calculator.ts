import type { ConfidenceAssessment, ConfidenceLevel } from './seasonal-types.ts';

export interface ConfidenceInput {
  dataCompletenessRatio: number; // 0 to 1
  supportingCount: number;
  opposingCount: number;
  unavailableCount: number;
  hasPrimaryAuxiliaryFeed: boolean; // CAMS dust for Harmattan, or snowfall series for Winter
  auxiliaryFeedLabel: string;
  hasForecastPersistence: boolean;
  totalHoursAvailable: number;
  isBorderlineRegion?: boolean;
}

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  low: 'Low confidence',
  moderate: 'Moderate confidence',
  high: 'High confidence',
};

/**
 * Evaluates qualitative confidence (Low / Moderate / High) strictly from
 * real data availability, indicator agreement, forecast persistence, and
 * source coverage. Never emits arbitrary percentage probabilities.
 */
export function calculateConfidence(input: ConfidenceInput): ConfidenceAssessment {
  const factors: string[] = [];
  let points = 0;

  // 1. Forecast & observational data completeness
  if (input.dataCompletenessRatio >= 0.85 && input.totalHoursAvailable >= 72) {
    points += 2;
    factors.push('Full multi-day atmospheric forecast data available');
  } else if (input.dataCompletenessRatio >= 0.6 && input.totalHoursAvailable >= 36) {
    points += 1;
    factors.push('Partial multi-day forecast data available');
  } else {
    factors.push('Limited forecast horizon or missing weather parameters');
  }

  // 2. Specialized monitoring feed availability (e.g., CAMS dust or snowfall series)
  if (input.hasPrimaryAuxiliaryFeed) {
    points += 1;
    factors.push(`${input.auxiliaryFeedLabel} available`);
  } else {
    points -= 1;
    factors.push(`${input.auxiliaryFeedLabel} unavailable — confidence reduced`);
  }

  // 3. Indicator agreement vs mixed signals
  const activeCount = input.supportingCount + input.opposingCount;
  if (activeCount >= 3) {
    const dominant = Math.max(input.supportingCount, input.opposingCount);
    const ratio = dominant / activeCount;
    if (ratio >= 0.8) {
      points += 2;
      factors.push('Independent atmospheric indicators strongly align');
    } else if (ratio >= 0.6) {
      points += 1;
      factors.push('Most atmospheric indicators point in the same direction');
    } else {
      factors.push('Mixed atmospheric signals across indicators');
    }
  } else {
    factors.push('Few decisive indicators available for comparison');
  }

  // 4. Multi-day persistence vs brief fluctuation
  if (input.hasForecastPersistence) {
    points += 1;
    factors.push('Signal persists across multiple forecast periods');
  } else {
    factors.push('Signal is short-lived or still emerging in the forecast');
  }

  if (input.unavailableCount >= 2) {
    points -= 1;
  }

  if (input.isBorderlineRegion) {
    points -= 1;
    factors.push('Location sits near a climatic transition zone');
  }

  let level: ConfidenceLevel;
  if (points >= 5 && input.hasPrimaryAuxiliaryFeed) {
    level = 'high';
  } else if (points >= 2) {
    level = 'moderate';
  } else {
    level = 'low';
  }

  const summaryByLevel: Record<ConfidenceLevel, string> = {
    high: 'Multiple live atmospheric indicators and forecast periods agree with key monitoring feeds available.',
    moderate:
      'Available weather indicators support this outlook, though some mixed signals or transition-zone factors remain.',
    low: 'Limited indicator agreement or missing monitoring data keeps certainty low. Monitor upcoming updates.',
  };

  return {
    level,
    label: CONFIDENCE_LABELS[level],
    summary: summaryByLevel[level],
    factors,
  };
}
