import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  Info,
  Loader2,
  MinusCircle,
  RefreshCw,
  Snowflake,
  Sparkles,
  Wind,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { convertTemp } from '../utils/weatherCodes';
import type {
  ConfidenceLevel,
  IndicatorAssessment,
  SeasonalAnalysisResult,
} from '../seasonal-intelligence/seasonal-types';
import type { SelectedLocation, TempUnit } from '../types/weather';

interface SeasonalIntelligencePageProps {
  location: SelectedLocation;
  result: SeasonalAnalysisResult | null;
  isLoading: boolean;
  error: string | null;
  unit: TempUnit;
  onRetry: () => void;
  onBackHome: () => void;
  onAskMetroAI: (promptQuestion: string) => void;
}

function getConfidenceStyle(level: ConfidenceLevel): string {
  if (level === 'high') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70';
  }
  if (level === 'moderate') {
    return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
}

function getAssessmentMeta(assessment: IndicatorAssessment) {
  switch (assessment) {
    case 'supporting':
      return {
        label: 'Supporting',
        icon: CheckCircle2,
        cls: 'text-emerald-600 dark:text-emerald-400',
      };
    case 'opposing':
      return {
        label: 'Opposing',
        icon: MinusCircle,
        cls: 'text-slate-500 dark:text-slate-400',
      };
    case 'unavailable':
      return {
        label: 'Unavailable',
        icon: AlertTriangle,
        cls: 'text-amber-600 dark:text-amber-400',
      };
    default:
      return {
        label: 'Neutral',
        icon: Info,
        cls: 'text-sky-600 dark:text-sky-400',
      };
  }
}

function formatLastUpdated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function deriveIntensityLabel(result: SeasonalAnalysisResult): string {
  if (result.primary === 'harmattan' && result.harmattan) {
    if (result.harmattan.stage === 'active') return 'Active / Strong';
    if (result.harmattan.stage === 'possible_onset') return 'Building';
    if (result.harmattan.stage === 'weakening') return 'Easing';
    if (result.harmattan.stage === 'early_signals') return 'Light / Early';
    return 'None detected';
  }
  if (result.primary === 'winter' && result.winter) {
    if (result.winter.stage === 'severe_cold') return 'Severe';
    if (result.winter.stage === 'active') return 'Active';
    if (result.winter.stage === 'approaching') return 'Building';
    if (result.winter.stage === 'weakening') return 'Easing';
    if (result.winter.stage === 'cooling_signals') return 'Mild / Cooling';
    return 'None detected';
  }
  return 'Minimal';
}

export function SeasonalIntelligencePage({
  location,
  result,
  isLoading,
  error,
  unit,
  onRetry,
  onBackHome,
  onAskMetroAI,
}: SeasonalIntelligencePageProps) {
  const primary = result?.primary ?? 'none';
  const Icon =
    primary === 'harmattan'
      ? Wind
      : primary === 'winter'
        ? Snowflake
        : Compass;

  const accentClass =
    primary === 'harmattan'
      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25'
      : primary === 'winter'
        ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25'
        : 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-300/60 dark:border-slate-700';

  const formatTempValue = (c: number | null | undefined) => {
    if (c === null || c === undefined || !Number.isFinite(c)) return 'Unavailable';
    return `${Math.round(convertTemp(c, unit))}°${unit}`;
  };

  const suggestedAiQuestion =
    primary === 'harmattan'
      ? `Is Harmattan active or approaching in ${location.name}, and what do the dust, humidity, and wind readings mean?`
      : primary === 'winter'
        ? `Explain the winter cold outlook, frost or snow risk, and wind chill for ${location.name}.`
        : `Are there any Harmattan or winter transition signals in the forecast for ${location.name}?`;

  const locationSub = [location.name, location.region, location.country]
    .filter((v, i, arr): v is string => Boolean(v) && arr.indexOf(v) === i)
    .join(', ');

  return (
    <div className="w-full min-w-0 space-y-5">
      <PageHeader
        title="Seasonal Intelligence"
        subtitle={`Harmattan & Winter monitoring for ${locationSub}`}
        icon={<Icon className="w-5 h-5" />}
        accentClass={accentClass}
        onBackHome={onBackHome}
        action={
          <button
            type="button"
            onClick={onRetry}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {isLoading && !result && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-8 flex items-center justify-center gap-3 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-sky-600 dark:text-sky-400" />
          <span>Evaluating live atmospheric, dust, wind, and cold indicators for {location.name}…</span>
        </div>
      )}

      {error && !result && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/70 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                Seasonal data temporarily unavailable
              </h2>
              <p className="mt-1 text-sm text-rose-800/90 dark:text-rose-300/90">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Primary Seasonal Status Card */}
          <Reveal variant="fade-up">
            <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {result.harmattan?.inMonitoringRegion
                        ? 'West Africa · Harmattan Monitor'
                        : `${result.location.hemisphere.charAt(0).toUpperCase() + result.location.hemisphere.slice(1)} Hemisphere · Winter Monitor`}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {result.stageLabel}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getConfidenceStyle(result.confidence.level)}`}
                    >
                      {result.confidence.label}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white leading-tight">
                    {result.statusTitle}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                    {result.shortSummary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onAskMetroAI(suggestedAiQuestion)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Ask Metro AI</span>
                </button>
              </div>

              {/* At-a-glance status tiles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200/75 dark:border-slate-800">
                <SummaryTile label="Estimated Window" value={result.expectedWindow} />
                <SummaryTile label="Intensity Monitoring" value={deriveIntensityLabel(result)} />
                <SummaryTile label="Forecast Period" value={result.forecastPeriod} />
              </div>
            </section>
          </Reveal>

          {/* Specialized Atmospheric & Monitoring Metrics */}
          <Reveal variant="fade-up" delay={60}>
            <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {result.harmattan?.inMonitoringRegion
                    ? 'Dust, Aerosol & Dry-Air Monitoring'
                    : 'Temperature, Wind Chill & Snowfall Monitoring'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Automatically selected for {location.name} based on coordinates and live weather signals
                </p>
              </div>

              {result.harmattan?.inMonitoringRegion ? (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <MetricTile
                      label="NE Wind Share (72h)"
                      value={`${result.harmattan.observedMetrics.neWindShareNext72hPercent}%`}
                      sub="Continental trade sector"
                    />
                    <MetricTile
                      label="48h Avg Humidity"
                      value={`${result.harmattan.observedMetrics.avgHumidityNext48hPercent}%`}
                      sub={
                        result.harmattan.observedMetrics.minHumidityNext48hPercent !== null
                          ? `Lowest ${result.harmattan.observedMetrics.minHumidityNext48hPercent}%`
                          : undefined
                      }
                    />
                    <MetricTile
                      label="Visibility"
                      value={
                        result.harmattan.observedMetrics.visibilityKm !== null
                          ? `${result.harmattan.observedMetrics.visibilityKm} km`
                          : 'Unavailable'
                      }
                      sub="Haze indicator"
                    />
                    <MetricTile
                      label="Dust (CAMS)"
                      value={
                        result.dust.available && result.dust.currentDustUgm3 !== null
                          ? `${Math.round(result.dust.currentDustUgm3)} μg/m³`
                          : 'Unavailable'
                      }
                      sub={
                        result.dust.available && result.dust.peakDustNext72hUgm3 !== null
                          ? `72h peak ${Math.round(result.dust.peakDustNext72hUgm3)} μg/m³`
                          : undefined
                      }
                    />
                    <MetricTile
                      label="PM10 / PM2.5"
                      value={
                        result.dust.available
                          ? `${result.dust.currentPm10Ugm3 !== null ? Math.round(result.dust.currentPm10Ugm3) : '—'} / ${result.dust.currentPm25Ugm3 !== null ? Math.round(result.dust.currentPm25Ugm3) : '—'} μg/m³`
                          : 'Unavailable'
                      }
                      sub={result.dust.available ? `Dust trend: ${result.dust.dustTrend}` : undefined}
                    />
                    <MetricTile
                      label="Aerosol Optical Depth"
                      value={
                        result.dust.available && result.dust.currentAod !== null
                          ? result.dust.currentAod.toFixed(2)
                          : 'Unavailable'
                      }
                      sub={
                        result.harmattan.observedMetrics.pressureHpa !== null
                          ? `Pressure ${result.harmattan.observedMetrics.pressureHpa} hPa`
                          : undefined
                      }
                    />
                  </div>

                  {!result.dust.available && (
                    <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
                      Dust monitoring data is currently unavailable. Classification relies on wind, humidity, pressure, and visibility readings, and confidence is reduced accordingly.
                    </div>
                  )}
                </>
              ) : result.winter ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <MetricTile
                    label="Current Temperature"
                    value={formatTempValue(result.winter.observedMetrics.currentTempC)}
                  />
                  <MetricTile
                    label="Wind Chill"
                    value={
                      result.winter.snowCold.windChillC !== null
                        ? formatTempValue(result.winter.snowCold.windChillC)
                        : 'Not active'
                    }
                    sub="Active at ≤10°C & wind ≥4.8 km/h"
                  />
                  <MetricTile
                    label="7-Day Low / High"
                    value={`${formatTempValue(result.winter.observedMetrics.minTempNext7dC)} / ${formatTempValue(result.winter.observedMetrics.maxTempNext7dC)}`}
                  />
                  <MetricTile
                    label="Freezing Hours (72h)"
                    value={`${result.winter.snowCold.freezingHoursNext72h}h`}
                    sub={`${result.winter.snowCold.freezingDaysCount} freezing day${result.winter.snowCold.freezingDaysCount === 1 ? '' : 's'} in 7d`}
                  />
                  <MetricTile
                    label="Snowfall (72h)"
                    value={
                      result.winter.snowCold.snowfallDataAvailable
                        ? `${result.winter.snowCold.snowfallNext72hCm ?? 0} cm`
                        : 'Unavailable'
                    }
                    sub={
                      result.winter.snowCold.snowfallDataAvailable
                        ? `7-day total ${result.winter.snowCold.snowfall7dTotalCm ?? 0} cm`
                        : undefined
                    }
                  />
                  <MetricTile
                    label="Frost Risk Days"
                    value={`${result.winter.snowCold.frostRiskDaysCount}`}
                    sub="Nights with lows ≤ 2°C"
                  />
                </div>
              ) : null}
            </section>
          </Reveal>

          {/* Early Warning Indicators Breakdown */}
          {result.indicators.length > 0 && (
            <Reveal variant="fade-up" delay={90}>
              <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Early Warning Indicators
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Multiple independent signals must align before a seasonal condition is declared active
                  </p>
                </div>
                <ul className="divide-y divide-slate-200/75 dark:divide-slate-800">
                  {result.indicators.map((ind) => {
                    const meta = getAssessmentMeta(ind.assessment);
                    const BadgeIcon = meta.icon;
                    return (
                      <li
                        key={ind.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {ind.label}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {ind.detail}
                          </p>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {ind.value}
                          </p>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-medium mt-0.5 ${meta.cls}`}
                          >
                            <BadgeIcon className="w-3.5 h-3.5" />
                            {meta.label}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </Reveal>
          )}

          {/* Expected Changes & Confidence */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Reveal variant="fade-up" delay={100}>
              <section className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-3">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Expected Seasonal Changes
                </h2>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                  {result.expectedChanges.map((item) => (
                    <li key={item} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>

                <div className="pt-3 mt-3 border-t border-slate-200/75 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <p>
                    <strong className="font-semibold text-slate-800 dark:text-slate-100">Observed:</strong>{' '}
                    {result.observationBasis.observedConditionsNote}
                  </p>
                  <p>
                    <strong className="font-semibold text-slate-800 dark:text-slate-100">Short-range forecast:</strong>{' '}
                    {result.observationBasis.forecastNote}
                  </p>
                  <p>
                    <strong className="font-semibold text-slate-800 dark:text-slate-100">Seasonal outlook:</strong>{' '}
                    {result.observationBasis.seasonalOutlookNote}
                  </p>
                </div>
              </section>
            </Reveal>

            <Reveal variant="fade-up" delay={120}>
              <section className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Confidence Level
                  </h2>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getConfidenceStyle(result.confidence.level)}`}
                  >
                    {result.confidence.label}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {result.confidence.summary}
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {result.confidence.factors.map((factor) => (
                    <li key={factor} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          </div>

          {/* Data Sources & Limitations */}
          <Reveal variant="fade-up" delay={130}>
            <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                  <Database className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>Data Sources &amp; Limitations</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Last updated: {formatLastUpdated(result.lastUpdatedIso)}</span>
                </div>
              </div>

              <ul className="space-y-1.5">
                {result.sources.map((src) => (
                  <li key={src.name}>
                    <strong className="font-semibold text-slate-800 dark:text-slate-200">{src.name}:</strong>{' '}
                    {src.status === 'active'
                      ? src.role
                      : src.detail || 'Currently unavailable'}
                  </li>
                ))}
              </ul>

              {result.limitations.length > 0 && (
                <ul className="pt-2 border-t border-slate-200/75 dark:border-slate-800 space-y-1 list-disc list-inside text-slate-500 dark:text-slate-400">
                  {result.limitations.map((lim) => (
                    <li key={lim}>{lim}</li>
                  ))}
                </ul>
              )}
            </section>
          </Reveal>
        </div>
      )}
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/75 dark:border-slate-700/70 px-3.5 py-3">
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
        {value}
      </p>
    </div>
  );
}

function MetricTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/55 border border-slate-200/75 dark:border-slate-700/70 px-3.5 py-3 min-w-0">
      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums truncate">
        {value}
      </p>
      {sub && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{sub}</p>
      )}
    </div>
  );
}
