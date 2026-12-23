import { useId, useState } from 'react';

export interface ChartPoint {
  label: string;
  value: number;
  secondaryLabel?: string;
}

interface AreaLineChartProps {
  points: ChartPoint[];
  strokeColor: string;
  fillColor: string;
  unitLabel: string;
  minOverride?: number;
  maxOverride?: number;
  height?: number;
  valueFormatter?: (v: number) => string;
  ariaLabel: string;
}

export function AreaLineChart({
  points,
  strokeColor,
  fillColor,
  unitLabel,
  minOverride,
  maxOverride,
  height = 148,
  valueFormatter,
  ariaLabel,
}: AreaLineChartProps) {
  const gradId = `area-${useId().replace(/:/g, '')}`;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) return null;

  const values = points.map((p) => p.value);
  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  const minVal = minOverride !== undefined ? Math.min(minOverride, dataMin) : dataMin;
  const maxVal = maxOverride !== undefined ? Math.max(maxOverride, dataMax) : dataMax;
  const span = Math.max(0.5, maxVal - minVal);

  const width = 640;
  const padX = 12;
  const padTop = 18;
  const padBottom = 26;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? width / 2 : padX + (idx / (points.length - 1)) * innerW;
    const y = padTop + (1 - (p.value - minVal) / span) * innerH;
    return { x, y, point: p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const formatVal = (v: number) => (valueFormatter ? valueFormatter(v) : `${Math.round(v)}${unitLabel}`);
  const active = hoveredIdx !== null ? coords[hoveredIdx] : null;
  const tickStep = Math.max(1, Math.floor(points.length / 5));

  return (
    <div className="relative w-full" onMouseLeave={() => setHoveredIdx(null)}>
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2 h-5">
        {active ? (
          <span className="font-medium text-slate-800 dark:text-slate-100 tabular-nums">
            {active.point.label}: {formatVal(active.point.value)}
            {active.point.secondaryLabel ? ` · ${active.point.secondaryLabel}` : ''}
          </span>
        ) : (
          <span>Hover or tap chart to inspect hourly readings</span>
        )}
        <span className="tabular-nums shrink-0">
          {formatVal(dataMin)} – {formatVal(dataMax)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={fillColor} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal subtle guide lines */}
        {[0, 0.5, 1].map((frac) => {
          const y = padTop + frac * innerH;
          return (
            <line
              key={frac}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
              strokeWidth="1"
              strokeDasharray={frac === 1 ? undefined : '4 4'}
            />
          );
        })}

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* X-axis tick labels */}
        {coords.map((c, idx) => {
          if (idx % tickStep !== 0 && idx !== coords.length - 1) return null;
          return (
            <text
              key={`${c.point.label}-${idx}`}
              x={c.x}
              y={height - 6}
              textAnchor={idx === 0 ? 'start' : idx === coords.length - 1 ? 'end' : 'middle'}
              className="fill-slate-400 dark:fill-slate-500 text-[11px] tabular-nums"
            >
              {c.point.label}
            </text>
          );
        })}

        {/* Active hover indicator */}
        {active && (
          <g>
            <line
              x1={active.x}
              y1={padTop}
              x2={active.x}
              y2={padTop + innerH}
              stroke={strokeColor}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.65"
            />
            <circle
              cx={active.x}
              cy={active.y}
              r="5"
              fill={strokeColor}
              className="stroke-white dark:stroke-slate-900"
              strokeWidth="2"
            />
          </g>
        )}

        {/* Interactive invisible hit columns */}
        {coords.map((c, idx) => {
          const colW = innerW / Math.max(1, coords.length);
          return (
            <rect
              key={`hit-${idx}`}
              x={c.x - colW / 2}
              y={0}
              width={colW}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHoveredIdx(idx)}
              onTouchStart={() => setHoveredIdx(idx)}
            />
          );
        })}
      </svg>
    </div>
  );
}

interface PrecipitationBarItem {
  label: string;
  amountMm: number;
  probability: number | null;
}

export function PrecipitationChart({ items }: { items: PrecipitationBarItem[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  if (items.length === 0) return null;

  const maxMm = Math.max(2, ...items.map((i) => i.amountMm));
  const active = hoveredIdx !== null ? items[hoveredIdx] : null;

  return (
    <div className="w-full" onMouseLeave={() => setHoveredIdx(null)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3 min-h-[20px]">
        {active ? (
          <span className="font-medium text-slate-800 dark:text-slate-100 tabular-nums">
            {active.label}: {active.amountMm.toFixed(1)} mm expected
            {active.probability !== null ? ` · ${Math.round(active.probability)}% chance` : ''}
          </span>
        ) : (
          <span>Bars show rainfall amount (mm) · Dot line shows chance (%)</span>
        )}
        <span className="tabular-nums">Scale max: {maxMm.toFixed(1)} mm/h</span>
      </div>

      <div className="grid grid-cols-12 sm:grid-cols-[repeat(24,minmax(0,1fr))] gap-1 items-end h-[132px] pt-3">
        {items.slice(0, 24).map((item, idx) => {
          const amountHeightPct = Math.max(item.amountMm > 0 ? 10 : 0, (item.amountMm / maxMm) * 100);
          const probPct = item.probability !== null ? Math.max(0, Math.min(100, item.probability)) : 0;
          const isHovered = hoveredIdx === idx;
          return (
            <button
              key={`${item.label}-${idx}`}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onFocus={() => setHoveredIdx(idx)}
              className="group relative h-full flex flex-col justify-end items-center focus:outline-none"
              aria-label={`${item.label}: ${item.amountMm.toFixed(1)} millimeters, ${item.probability ?? 'unavailable'} percent chance`}
            >
              {/* Probability indicator dot */}
              {item.probability !== null && (
                <span
                  aria-hidden="true"
                  className={`absolute w-1.5 h-1.5 rounded-full transition-transform ${
                    probPct >= 40 ? 'bg-sky-500 dark:bg-sky-300' : 'bg-slate-400/70 dark:bg-slate-500/70'
                  } ${isHovered ? 'scale-150' : ''}`}
                  style={{ bottom: `calc(${probPct * 0.92}% + 2px)` }}
                />
              )}
              {/* Rainfall amount bar */}
              <span
                className={`w-full rounded-t-sm transition-all duration-300 ${
                  item.amountMm > 0
                    ? isHovered
                      ? 'bg-sky-500 dark:bg-sky-400'
                      : 'bg-sky-600/80 dark:bg-sky-500/75'
                    : isHovered
                      ? 'bg-slate-300 dark:bg-slate-700'
                      : 'bg-slate-200/70 dark:bg-slate-800'
                }`}
                style={{ height: `${item.amountMm > 0 ? amountHeightPct : 4}%` }}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
        <span>{items[0]?.label}</span>
        <span>{items[Math.floor(items.length / 3)]?.label}</span>
        <span>{items[Math.floor((items.length * 2) / 3)]?.label}</span>
        <span>{items[items.length - 1]?.label}</span>
      </div>
    </div>
  );
}

interface CompassDialProps {
  directionDeg: number;
  directionLabel: string;
  speedKmh: number;
}

export function CompassDial({ directionDeg, directionLabel, speedKmh }: CompassDialProps) {
  return (
    <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
      <svg viewBox="0 0 180 180" className="w-full h-full" role="img" aria-label={`Wind from ${directionLabel} at ${Math.round(directionDeg)} degrees`}>
        {/* Outer dial ring */}
        <circle
          cx="90"
          cy="90"
          r="76"
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="2"
        />
        <circle
          cx="90"
          cy="90"
          r="64"
          fill="none"
          stroke="currentColor"
          className="text-slate-100 dark:text-slate-800/60"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {/* Tick marks */}
        {Array.from({ length: 16 }).map((_, idx) => {
          const angle = (idx * 22.5 * Math.PI) / 180;
          const isCardinal = idx % 4 === 0;
          const r1 = isCardinal ? 66 : 70;
          const r2 = 76;
          return (
            <line
              key={idx}
              x1={90 + Math.sin(angle) * r1}
              y1={90 - Math.cos(angle) * r1}
              x2={90 + Math.sin(angle) * r2}
              y2={90 - Math.cos(angle) * r2}
              stroke="currentColor"
              className={isCardinal ? 'text-slate-500 dark:text-slate-400' : 'text-slate-300 dark:text-slate-700'}
              strokeWidth={isCardinal ? 2.2 : 1.2}
            />
          );
        })}

        {/* Cardinal Labels */}
        <text x="90" y="28" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-xs font-semibold">N</text>
        <text x="152" y="94" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-xs font-medium">E</text>
        <text x="90" y="160" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-xs font-medium">S</text>
        <text x="28" y="94" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-xs font-medium">W</text>

        {/* Rotating direction arrow */}
        <g
          style={{
            transform: `rotate(${Math.round(directionDeg)}deg)`,
            transformOrigin: '90px 90px',
            transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <polygon points="90,26 83,46 90,41 97,46" className="fill-sky-600 dark:fill-sky-400" />
          <circle cx="90" cy="144" r="3.5" className="fill-slate-400 dark:fill-slate-500" />
        </g>
      </svg>

      {/* Center readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums leading-none">
          {Math.round(speedKmh)}
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">km/h</span>
        <span className="text-xs font-semibold text-sky-700 dark:text-sky-400 mt-1 tabular-nums">
          {directionLabel} · {Math.round(directionDeg)}°
        </span>
      </div>
    </div>
  );
}

interface DaylightArcChartProps {
  sunriseLabel: string;
  sunsetLabel: string;
  progress: number; // 0..1 when daytime, <0 before sunrise, >1 after sunset
  isDay: boolean;
}

export function DaylightArcChart({ sunriseLabel, sunsetLabel, progress, isDay }: DaylightArcChartProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const angle = Math.PI - clamped * Math.PI;
  const cx = 160;
  const cy = 128;
  const rx = 122;
  const ry = 92;

  const sunX = cx + Math.cos(angle) * rx;
  const sunY = cy - Math.sin(angle) * ry;

  return (
    <div className="w-full max-w-sm mx-auto">
      <svg viewBox="0 0 320 156" className="w-full h-auto overflow-visible" role="img" aria-label="Solar path from sunrise to sunset">
        {/* Horizon line */}
        <line
          x1="20"
          y1={cy}
          x2="300"
          y2={cy}
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-700"
          strokeWidth="1.5"
        />

        {/* Full arc track */}
        <path
          d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="3"
          strokeDasharray="6 6"
        />

        {/* Elapsed daylight arc */}
        {isDay && (
          <path
            d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}

        {/* Sunrise & Sunset horizon points */}
        <circle cx={cx - rx} cy={cy} r="4.5" fill="#F59E0B" />
        <circle cx={cx + rx} cy={cy} r="4.5" fill="#EA580C" />

        {/* Current Sun position */}
        {isDay && (
          <g>
            <circle cx={sunX} cy={sunY} r="14" fill="#FBBF24" opacity="0.22" />
            <circle
              cx={sunX}
              cy={sunY}
              r="7.5"
              fill="#F59E0B"
              className="stroke-white dark:stroke-slate-900"
              strokeWidth="2.5"
            />
          </g>
        )}

        <text x={cx - rx} y={cy + 20} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-xs font-medium tabular-nums">
          {sunriseLabel}
        </text>
        <text x={cx + rx} y={cy + 20} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-xs font-medium tabular-nums">
          {sunsetLabel}
        </text>
      </svg>
    </div>
  );
}
