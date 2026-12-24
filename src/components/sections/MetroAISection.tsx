import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Compass,
  Lightbulb,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import { Reveal } from '../Reveal';
import {
  askWeatherQuestion,
  buildWeatherAiContext,
  requestWeatherAnalysis,
} from '../../services/weatherAiApi';
import type { SeasonalAnalysisResult } from '../../seasonal-intelligence/seasonal-types';
import type {
  DailyItem,
  HourlyItem,
  SelectedLocation,
  TempUnit,
  WeatherAiAnalysis,
  WeatherAiMessage,
  WeatherForecastResponse,
} from '../../types/weather';

interface MetroAISectionProps {
  location: SelectedLocation;
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  dailyItems: DailyItem[];
  currentVisibilityMeters: number | null;
  currentUvIndex: number | null;
  currentPressureHpa: number | null;
  currentDewPointC: number | null;
  unit: TempUnit;
  now: Date;
  seasonalResult?: SeasonalAnalysisResult | null;
  pendingPrompt?: { id: number; text: string } | null;
  onPendingPromptHandled?: () => void;
}

const DEFAULT_SUGGESTED_QUESTIONS = [
  'Will it rain this afternoon?',
  'Is tomorrow suitable for outdoor activities?',
  'Which day will be the warmest this week?',
  'Should I carry an umbrella today?',
  'Will it be cold tonight?',
  'What should I expect this weekend?',
];

export function MetroAISection({
  location,
  forecast,
  hourlyItems,
  dailyItems,
  currentVisibilityMeters,
  currentUvIndex,
  currentPressureHpa,
  currentDewPointC,
  unit,
  now,
  seasonalResult,
  pendingPrompt,
  onPendingPromptHandled,
}: MetroAISectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const askAbortRef = useRef<AbortController | null>(null);
  const lastAnalyzedKeyRef = useRef<string | null>(null);
  const lastHandledPromptIdRef = useRef<number | null>(null);

  const [isInView, setIsInView] = useState(false);
  const [analysis, setAnalysis] = useState<WeatherAiAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [messages, setMessages] = useState<WeatherAiMessage[]>([]);
  const [questionInput, setQuestionInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);

  const contextKey = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}:${forecast.current.time}:${unit}`;

  const suggestedQuestions = useMemo(() => {
    if (seasonalResult?.harmattan?.inMonitoringRegion) {
      return [
        'Is Harmattan coming soon or active?',
        'How strong is the dust and haze right now?',
        'Will it rain this afternoon?',
        'Is tomorrow suitable for outdoor activities?',
        'Which day will be the warmest this week?',
      ];
    }
    if (seasonalResult?.primary === 'winter') {
      return [
        'Are winter cold conditions getting stronger?',
        'Is snow or frost expected this week?',
        'How cold will it feel with wind chill?',
        'Is tomorrow suitable for outdoor activities?',
        'What should I expect this weekend?',
      ];
    }
    return DEFAULT_SUGGESTED_QUESTIONS;
  }, [seasonalResult]);

  const weatherContext = useMemo(
    () =>
      buildWeatherAiContext({
        location,
        forecast,
        hourlyItems,
        dailyItems,
        currentVisibilityMeters,
        currentUvIndex,
        currentPressureHpa,
        currentDewPointC,
        unit,
        now,
        seasonalResult,
      }),
    [
      location,
      forecast,
      hourlyItems,
      dailyItems,
      currentVisibilityMeters,
      currentUvIndex,
      currentPressureHpa,
      currentDewPointC,
      unit,
      now,
      seasonalResult,
    ]
  );

  const weatherContextRef = useRef(weatherContext);
  weatherContextRef.current = weatherContext;

  // Observe when section enters viewport so we don't trigger AI calls needlessly on initial load
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '120px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const runAnalysis = useCallback(async (forceKey?: string) => {
    const key = forceKey ?? contextKey;
    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    lastAnalyzedKeyRef.current = key;
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const result = await requestWeatherAnalysis(weatherContextRef.current, controller.signal);
      if (!controller.signal.aborted) {
        setAnalysis(result);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setAnalysisError((err as Error).message || 'Unable to generate AI weather analysis.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsAnalyzing(false);
      }
    }
  }, [contextKey]);

  // Reset stale AI state strictly when city, forecast timestamp, or unit changes
  useEffect(() => {
    askAbortRef.current?.abort();
    analyzeAbortRef.current?.abort();
    setMessages([]);
    setAnalysis(null);
    setAnalysisError(null);
    lastAnalyzedKeyRef.current = null;
  }, [contextKey]);

  // Run forecast analysis once the section is in view for the active context key
  useEffect(() => {
    if (!isInView || lastAnalyzedKeyRef.current === contextKey) return;
    void runAnalysis(contextKey);
    return () => {
      analyzeAbortRef.current?.abort();
    };
  }, [isInView, contextKey, runAnalysis]);

  const handleAsk = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isAsking) return;

    const userMsg: WeatherAiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };

    const nextHistory = [...messages.filter((m) => !m.isError), userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setQuestionInput('');
    setIsAsking(true);

    askAbortRef.current?.abort();
    const controller = new AbortController();
    askAbortRef.current = controller;

    try {
      const answer = await askWeatherQuestion(
        weatherContextRef.current,
        trimmed,
        nextHistory.slice(0, -1),
        controller.signal
      );
      if (!controller.signal.aborted) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: answer,
            timestamp: Date.now(),
          },
        ]);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            content: (err as Error).message || 'Could not reach Metro AI right now. Please try again.',
            timestamp: Date.now(),
            isError: true,
          },
        ]);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsAsking(false);
      }
    }
  };

  // Auto-submit a question requested from the Seasonal Intelligence panel
  useEffect(() => {
    if (!pendingPrompt || lastHandledPromptIdRef.current === pendingPrompt.id) return;
    lastHandledPromptIdRef.current = pendingPrompt.id;
    setIsInView(true);
    void handleAsk(pendingPrompt.text);
    onPendingPromptHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  return (
    <section
      id="metro-ai"
      ref={sectionRef}
      className="scroll-mt-8"
      aria-labelledby="metro-ai-heading"
    >
      <Reveal variant="scale">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-slate-100 border border-indigo-400/25 p-5 sm:p-8 shadow-xl shadow-indigo-950/15">
          {/* Subtle atmospheric glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-28 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-sky-500/15 blur-3xl"
          />

          {/* Header */}
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-indigo-900/40 shrink-0">
                <Sparkles className="w-5 h-5" />
              </span>
              <div>
                <h2
                  id="metro-ai-heading"
                  className="font-display text-2xl font-semibold text-white tracking-tight"
                >
                  Metro AI
                </h2>
                <p className="text-sm text-indigo-200/85">
                  Forecast analyst synced to {location.name}
                  {location.country ? `, ${location.country}` : ''} · Powered by Gemini
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void runAnalysis(contextKey)}
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium text-white transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
              <span>{isAnalyzing ? 'Analyzing...' : analysis ? 'Refresh analysis' : 'Analyze forecast'}</span>
            </button>
          </div>

          {/* Analysis Body */}
          <div className="relative mt-6 space-y-6">
            {isAnalyzing && !analysis && (
              <div className="rounded-xl bg-white/5 border border-white/10 p-6 flex items-center gap-3 text-sm text-indigo-100">
                <Loader2 className="w-5 h-5 animate-spin text-sky-400 shrink-0" />
                <span>Studying live current, hourly, and 7-day forecast data for {location.name}...</span>
              </div>
            )}

            {analysisError && !isAnalyzing && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 text-sm text-rose-100">
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                  <span>{analysisError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void runAnalysis(contextKey)}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/40 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {analysis && (
              <div className="space-y-6">
                {/* A. Weather Overview */}
                <div className="rounded-xl bg-white/[0.06] border border-white/10 p-5">
                  <p className="text-xs font-medium text-sky-300 mb-2">Weather overview</p>
                  <p className="text-base text-white/95 leading-relaxed">{analysis.overview}</p>
                </div>

                {/* B. What to Expect Today */}
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">What to expect today</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {(
                      [
                        { label: 'Morning', text: analysis.todayOutlook.morning },
                        { label: 'Afternoon', text: analysis.todayOutlook.afternoon },
                        { label: 'Evening', text: analysis.todayOutlook.evening },
                      ] as const
                    ).map((slot) => (
                      <div
                        key={slot.label}
                        className="rounded-xl bg-white/[0.05] border border-white/10 p-4"
                      >
                        <p className="text-xs font-semibold text-sky-300">{slot.label}</p>
                        <p className="mt-1.5 text-sm text-slate-200 leading-relaxed">{slot.text}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* C. Weather Possibilities & D. Personal Recommendations */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="rounded-xl bg-white/[0.05] border border-white/10 p-5 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <Compass className="w-4 h-4 text-sky-300" />
                      <h3 className="text-sm font-semibold text-white">Weather possibilities</h3>
                    </div>
                    <p className="text-xs text-indigo-200/75">
                      Potential developments inferred from the forecast — not guaranteed outcomes.
                    </p>
                    <ul className="space-y-3">
                      {analysis.possibilities.map((item) => (
                        <li key={item.title} className="pb-3 border-b border-white/10 last:border-b-0 last:pb-0">
                          <p className="text-sm font-medium text-white">{item.title}</p>
                          <p className="mt-0.5 text-xs text-slate-200/90 leading-relaxed">{item.detail}</p>
                          <p className="mt-1 text-[11px] text-sky-300/90">Forecast basis: {item.basis}</p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-white/[0.05] border border-white/10 p-5 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-300" />
                      <h3 className="text-sm font-semibold text-white">Personal recommendations</h3>
                    </div>
                    <p className="text-xs text-indigo-200/75">
                      Practical suggestions based on today’s conditions for {location.name}.
                    </p>
                    <ul className="space-y-3">
                      {analysis.recommendations.map((rec) => (
                        <li key={`${rec.category}-${rec.advice}`} className="pb-3 border-b border-white/10 last:border-b-0 last:pb-0">
                          <p className="text-xs font-semibold text-amber-300">{rec.category}</p>
                          <p className="mt-0.5 text-sm text-slate-200 leading-relaxed">{rec.advice}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* E. Seven-Day Weather Analysis */}
                <div className="rounded-xl bg-white/[0.05] border border-white/10 p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <CalendarDays className="w-4 h-4 text-sky-300" />
                    <h3 className="text-sm font-semibold text-white">Seven-day weather analysis</h3>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {analysis.sevenDayAnalysis.summary}
                  </p>
                  <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-white/10">
                    <div>
                      <p className="text-[11px] text-indigo-200/75">Warmest day</p>
                      <p className="mt-0.5 text-xs font-semibold text-white">{analysis.sevenDayAnalysis.warmestDay}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-indigo-200/75">Coolest day</p>
                      <p className="mt-0.5 text-xs font-semibold text-white">{analysis.sevenDayAnalysis.coolestDay}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-indigo-200/75">Wettest day</p>
                      <p className="mt-0.5 text-xs font-semibold text-white">{analysis.sevenDayAnalysis.wettestDay}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-indigo-200/75">Windiest day</p>
                      <p className="mt-0.5 text-xs font-semibold text-white">{analysis.sevenDayAnalysis.windiestDay}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-indigo-200/80">
                    Trend: {analysis.sevenDayAnalysis.trend}
                  </p>
                </div>
              </div>
            )}

            {/* F. Ask Metro AI */}
            <div className="pt-5 border-t border-white/10 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Ask Metro AI</h3>
                <p className="text-xs text-indigo-200/75 mt-0.5">
                  Questions are answered using {location.name}’s current forecast data.
                </p>
              </div>

              {/* Quick suggestion chips (interactive buttons) */}
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isAsking}
                    onClick={() => void handleAsk(q)}
                    className="px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 text-xs text-slate-200 transition-colors disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              {/* Conversation History */}
              {messages.length > 0 && (
                <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-sky-600/35 border border-sky-400/30 text-white ml-auto max-w-[88%]'
                          : msg.isError
                            ? 'bg-rose-500/20 border border-rose-400/35 text-rose-100 mr-auto max-w-[92%]'
                            : 'bg-white/[0.07] border border-white/10 text-slate-100 mr-auto max-w-[92%]'
                      }`}
                    >
                      <p className="text-[11px] font-medium mb-1 opacity-75">
                        {msg.role === 'user' ? 'You' : 'Metro AI'}
                      </p>
                      <p className="whitespace-pre-line">{msg.content}</p>
                    </div>
                  ))}
                  {isAsking && (
                    <div className="rounded-xl px-4 py-3 bg-white/[0.05] border border-white/10 text-sm text-indigo-200 inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                      <span>Checking forecast details...</span>
                    </div>
                  )}
                </div>
              )}

              {/* Question Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAsk(questionInput);
                }}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  maxLength={500}
                  placeholder={`Ask about ${location.name}'s weather...`}
                  aria-label="Ask Metro AI a question"
                  className="flex-1 h-11 px-4 rounded-xl bg-white/[0.08] border border-white/15 text-sm text-white placeholder:text-indigo-200/60 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25 transition-colors"
                />
                <button
                  type="submit"
                  disabled={isAsking || questionInput.trim().length === 0}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {isAsking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Ask</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
