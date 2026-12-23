import { useId } from 'react';

interface MetroLogoMarkProps {
  size?: number;
  className?: string;
}

export function MetroLogoMark({ size = 40, className = '' }: MetroLogoMarkProps) {
  const uid = useId().replace(/:/g, '');
  const sunId = `mlm-sun-${uid}`;
  const cloudId = `mlm-cloud-${uid}`;
  const ringId = `mlm-ring-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={sunId} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFF5A8" />
          <stop offset="55%" stopColor="#FFC720" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
        <linearGradient id={cloudId} x1="28" y1="22" x2="28" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="48%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={ringId} x1="8" y1="45" x2="56" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="52%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
      </defs>

      {/* Sun back arc */}
      <path
        d="M54.5 23.5c1.8 4.4-5.6 12-18.8 18.2"
        stroke={`url(#${ringId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Rays */}
      <g stroke="#FBBF24" strokeWidth="1.9" strokeLinecap="round">
        <line x1="40" y1="9" x2="40" y2="13" />
        <line x1="50" y1="13" x2="47" y2="16" />
        <line x1="55" y1="22" x2="51" y2="22.5" />
        <line x1="30" y1="13" x2="33" y2="16" />
      </g>
      {/* Golden Sun */}
      <circle cx="40" cy="24" r="9.5" fill={`url(#${sunId})`} />
      {/* Sculpted Cloud */}
      <path
        d="M17.5 44h23.5c5.8 0 10.5-4.3 10.5-9.6 0-4.9-3.9-8.9-8.9-9.5-1.5-6.6-7.6-11.4-14.9-11.4-8.4 0-15.2 6.5-15.2 14.5 0 .3 0 .7.1 1-3.4 1.3-5.8 4.4-5.8 8.1 0 3.8 3.1 6.9 7 6.9h3.7Z"
        fill={`url(#${cloudId})`}
      />
      {/* Front Orbital Swoosh */}
      <path
        d="M8.5 40.5c5.2 6.2 21.8 4.8 36.4-2.8 7.5-3.9 12.6-8.9 11.4-13"
        stroke={`url(#${ringId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
