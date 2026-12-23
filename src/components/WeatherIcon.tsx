import { useId } from 'react';
import { getWeatherInfo } from '../utils/weatherCodes';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  size?: number;
  className?: string;
}

export function WeatherIcon({ code, isDay = true, size = 40, className = '' }: WeatherIconProps) {
  const uid = useId().replace(/:/g, '');
  const { icon } = getWeatherInfo(code);

  const sunGrad = `sun-${uid}`;
  const moonGrad = `moon-${uid}`;
  const cloudGrad = `cloud-${uid}`;
  const cloudDarkGrad = `cloudDark-${uid}`;

  const renderSun = (cx = 32, cy = 32, r = 13, rays = true) => (
    <g>
      {rays && (
        <g stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" opacity="0.9">
          <line x1={cx} y1={cy - r - 8} x2={cx} y2={cy - r - 4} />
          <line x1={cx} y1={cy + r + 4} x2={cx} y2={cy + r + 8} />
          <line x1={cx - r - 8} y1={cy} x2={cx - r - 4} y2={cy} />
          <line x1={cx + r + 4} y1={cy} x2={cx + r + 8} y2={cy} />
          <line x1={cx - r * 0.72 - 5} y1={cy - r * 0.72 - 5} x2={cx - r * 0.72 - 2.5} y2={cy - r * 0.72 - 2.5} />
          <line x1={cx + r * 0.72 + 2.5} y1={cy + r * 0.72 + 2.5} x2={cx + r * 0.72 + 5} y2={cy + r * 0.72 + 5} />
          <line x1={cx + r * 0.72 + 2.5} y1={cy - r * 0.72 - 2.5} x2={cx + r * 0.72 + 5} y2={cy - r * 0.72 - 5} />
          <line x1={cx - r * 0.72 - 5} y1={cy + r * 0.72 + 5} x2={cx - r * 0.72 - 2.5} y2={cy + r * 0.72 + 2.5} />
        </g>
      )}
      <circle cx={cx} cy={cy} r={r} fill={`url(#${sunGrad})`} />
    </g>
  );

  const renderMoon = (cx = 34, cy = 30, scale = 1) => (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <path
        d="M6.5 -14.5C-1.5 -14.5 -8 -8 -8 0C-8 8 -1.5 14.5 6.5 14.5C9.4 14.5 12.1 13.6 14.3 12.1C11.9 12.7 9.3 12.7 6.8 11.7C0.8 9.2 -2 2.3 0.5 -3.7C1.7 -6.6 3.9 -8.9 6.6 -10.3C8.5 -11.3 10.6 -11.8 12.7 -11.8C10.9 -13.5 8.8 -14.5 6.5 -14.5Z"
        fill={`url(#${moonGrad})`}
      />
      <circle cx="-11" cy="-9" r="1.4" fill="#CBD5E1" opacity="0.85" />
      <circle cx="-14" cy="-2" r="1" fill="#E2E8F0" opacity="0.7" />
    </g>
  );

  const renderCloud = (dark = false, offsetX = 0, offsetY = 0, scale = 1) => (
    <g transform={`translate(${offsetX}, ${offsetY}) scale(${scale})`}>
      <path
        d="M19 46H45C50.52 46 55 41.75 55 36.5C55 31.68 51.22 27.69 46.31 27.09C44.83 20.16 38.57 15 31.05 15C22.43 15 15.45 21.84 15.45 30.28C15.45 30.65 15.46 31.01 15.49 31.37C12.26 32.68 10 35.78 10 39.41C10 43.05 12.95 46 16.59 46H19Z"
        fill={`url(#${dark ? cloudDarkGrad : cloudGrad})`}
      />
    </g>
  );

  const renderContent = () => {
    switch (icon) {
      case 'clear':
        return isDay ? renderSun(32, 32, 13, true) : renderMoon(32, 32, 1.15);

      case 'mainly-clear':
        return (
          <g>
            {isDay ? renderSun(26, 24, 10, true) : renderMoon(26, 24, 0.9)}
            {renderCloud(false, 12, 14, 0.72)}
          </g>
        );

      case 'partly-cloudy':
        return (
          <g>
            {isDay ? renderSun(41, 22, 10, true) : renderMoon(42, 22, 0.85)}
            {renderCloud(false, -2, 8, 0.92)}
          </g>
        );

      case 'overcast':
        return (
          <g opacity="0.98">
            {renderCloud(true, 10, 0, 0.78)}
            {renderCloud(false, -2, 8, 0.92)}
          </g>
        );

      case 'fog':
        return (
          <g>
            {renderCloud(false, 0, -2, 0.86)}
            <g stroke="#94A3B8" strokeWidth="3.2" strokeLinecap="round">
              <line x1="12" y1="44" x2="46" y2="44" />
              <line x1="18" y1="51" x2="52" y2="51" opacity="0.8" />
              <line x1="14" y1="57" x2="40" y2="57" opacity="0.55" />
            </g>
          </g>
        );

      case 'drizzle':
        return (
          <g>
            {renderCloud(true, 0, -4, 0.92)}
            <g stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round">
              <line x1="22" y1="46" x2="20" y2="51" />
              <line x1="33" y1="47" x2="31" y2="52" />
              <line x1="44" y1="46" x2="42" y2="51" />
            </g>
          </g>
        );

      case 'rain':
        return (
          <g>
            {renderCloud(true, 0, -5, 0.94)}
            <g stroke="#0EA5E9" strokeWidth="3" strokeLinecap="round">
              <line x1="21" y1="45" x2="17" y2="55" />
              <line x1="32" y1="45" x2="28" y2="57" />
              <line x1="43" y1="45" x2="39" y2="55" />
            </g>
          </g>
        );

      case 'heavy-rain':
        return (
          <g>
            {renderCloud(true, 0, -6, 0.95)}
            <g stroke="#0284C7" strokeWidth="3" strokeLinecap="round">
              <line x1="18" y1="44" x2="13" y2="56" />
              <line x1="28" y1="45" x2="23" y2="58" />
              <line x1="38" y1="44" x2="33" y2="56" />
              <line x1="48" y1="45" x2="43" y2="57" />
            </g>
          </g>
        );

      case 'snow':
        return (
          <g>
            {renderCloud(false, 0, -5, 0.92)}
            <g fill="#7DD3FC">
              <circle cx="21" cy="48" r="2.7" />
              <circle cx="32" cy="53" r="2.7" />
              <circle cx="43" cy="48" r="2.7" />
              <circle cx="26" cy="57" r="2.1" opacity="0.75" />
              <circle cx="39" cy="57" r="2.1" opacity="0.75" />
            </g>
          </g>
        );

      case 'thunderstorm':
        return (
          <g>
            {renderCloud(true, 0, -6, 0.95)}
            <path
              d="M34 38L25 50H32L29 60L41 46H34L37 38H34Z"
              fill="#FBBF24"
              stroke="#D97706"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <line x1="18" y1="46" x2="15" y2="53" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="47" y1="46" x2="44" y2="53" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={getWeatherInfo(code).label}
    >
      <defs>
        <linearGradient id={sunGrad} x1="19" y1="19" x2="45" y2="45" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={moonGrad} x1="-8" y1="-15" x2="14" y2="15" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F1F5F9" />
          <stop offset="1" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={cloudGrad} x1="14" y1="16" x2="50" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={cloudDarkGrad} x1="14" y1="16" x2="50" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#CBD5E1" />
          <stop offset="1" stopColor="#64748B" />
        </linearGradient>
      </defs>
      {renderContent()}
    </svg>
  );
}
