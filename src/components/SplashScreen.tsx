import { useEffect, useMemo, useRef, useState } from 'react';

type SplashScene = 'sunny' | 'covering' | 'rain' | 'clearing' | 'final';

interface SplashScreenProps {
  /** Real startup progress between 0 and 100 */
  startupProgress: number;
  /** Quiet single-line status message representing actual startup work */
  statusLabel: string;
  /** True once initial location/weather attempt has settled (success or graceful fallback) */
  isAppReady: boolean;
  /** Called after the exit fade finishes so SplashScreen can unmount cleanly */
  onFinish: () => void;
}

interface StarDef {
  id: number;
  x: number;
  y: number;
  size: number;
  dur: number;
  delay: number;
  baseOpacity: number;
}

interface RainDrop {
  x: number;
  y: number;
  length: number;
  speed: number;
  alpha: number;
  thickness: number;
  drift: number;
}

const SCENE_TIMINGS = {
  covering: 2200,
  rain: 3900,
  clearing: 6900,
  final: 8700,
  exit: 9850,
} as const;

const EXIT_FADE_MS = 620;

const STARS: StarDef[] = [
  { id: 1, x: 7, y: 11, size: 2.2, dur: 3.1, delay: 0.2, baseOpacity: 0.9 },
  { id: 2, x: 14, y: 22, size: 1.5, dur: 4.4, delay: 1.1, baseOpacity: 0.7 },
  { id: 3, x: 19, y: 8, size: 1.8, dur: 3.8, delay: 0.6, baseOpacity: 0.85 },
  { id: 4, x: 26, y: 15, size: 2.5, dur: 2.9, delay: 1.7, baseOpacity: 0.95 },
  { id: 5, x: 31, y: 6, size: 1.4, dur: 4.7, delay: 0.4, baseOpacity: 0.65 },
  { id: 6, x: 37, y: 19, size: 1.7, dur: 3.5, delay: 2.0, baseOpacity: 0.8 },
  { id: 7, x: 43, y: 9, size: 2.0, dur: 4.1, delay: 0.9, baseOpacity: 0.75 },
  { id: 8, x: 51, y: 5, size: 1.6, dur: 3.3, delay: 1.5, baseOpacity: 0.8 },
  { id: 9, x: 58, y: 13, size: 2.3, dur: 4.0, delay: 0.3, baseOpacity: 0.9 },
  { id: 10, x: 64, y: 7, size: 1.5, dur: 3.6, delay: 1.9, baseOpacity: 0.7 },
  { id: 11, x: 71, y: 17, size: 1.9, dur: 4.3, delay: 0.7, baseOpacity: 0.85 },
  { id: 12, x: 78, y: 10, size: 2.4, dur: 3.0, delay: 1.3, baseOpacity: 0.95 },
  { id: 13, x: 85, y: 19, size: 1.6, dur: 4.6, delay: 0.1, baseOpacity: 0.75 },
  { id: 14, x: 92, y: 12, size: 2.1, dur: 3.4, delay: 1.6, baseOpacity: 0.88 },
  { id: 15, x: 11, y: 34, size: 1.4, dur: 4.2, delay: 0.8, baseOpacity: 0.6 },
  { id: 16, x: 23, y: 29, size: 1.8, dur: 3.9, delay: 1.4, baseOpacity: 0.7 },
  { id: 17, x: 88, y: 31, size: 1.6, dur: 4.5, delay: 0.5, baseOpacity: 0.65 },
  { id: 18, x: 95, y: 27, size: 2.0, dur: 3.2, delay: 2.1, baseOpacity: 0.8 },
  { id: 19, x: 5, y: 44, size: 1.5, dur: 4.1, delay: 1.2, baseOpacity: 0.6 },
  { id: 20, x: 91, y: 46, size: 1.4, dur: 3.7, delay: 0.4, baseOpacity: 0.55 },
  { id: 21, x: 15, y: 58, size: 1.7, dur: 4.0, delay: 1.8, baseOpacity: 0.55 },
  { id: 22, x: 84, y: 61, size: 1.8, dur: 3.5, delay: 0.9, baseOpacity: 0.6 },
  { id: 23, x: 63, y: 74, size: 2.2, dur: 3.2, delay: 0.3, baseOpacity: 0.85 },
  { id: 24, x: 29, y: 71, size: 1.5, dur: 4.4, delay: 1.1, baseOpacity: 0.6 },
];

const PARTICLES = [
  { id: 1, x: 18, y: 64, size: 3, dur: 7.5, delay: 0.2 },
  { id: 2, x: 32, y: 52, size: 2.5, dur: 8.2, delay: 1.4 },
  { id: 3, x: 48, y: 70, size: 2.8, dur: 6.8, delay: 0.7 },
  { id: 4, x: 66, y: 58, size: 3.2, dur: 7.9, delay: 2.1 },
  { id: 5, x: 79, y: 66, size: 2.4, dur: 8.6, delay: 1.0 },
  { id: 6, x: 40, y: 40, size: 2.2, dur: 7.2, delay: 2.6 },
];

const SUN_RAYS = [
  { angle: 0, len: 30, w: 6.5 },
  { angle: 40, len: 26, w: 5.5 },
  { angle: 80, len: 28, w: 6 },
  { angle: 120, len: 23, w: 5 },
  { angle: 160, len: 22, w: 5 },
  { angle: 200, len: 24, w: 5.5 },
  { angle: 240, len: 26, w: 5.5 },
  { angle: 280, len: 28, w: 6 },
  { angle: 320, len: 29, w: 6.2 },
];

function createRainDrop(width: number, height: number, scatterY: boolean): RainDrop {
  const spawnLeft = width * 0.2;
  const spawnSpan = width * 0.6;
  return {
    x: spawnLeft + Math.random() * spawnSpan,
    y: scatterY ? Math.random() * height : -12 - Math.random() * 28,
    length: 14 + Math.random() * 14,
    speed: 4.8 + Math.random() * 3.4,
    alpha: 0.35 + Math.random() * 0.48,
    thickness: 1.15 + Math.random() * 1.1,
    drift: -0.68 - Math.random() * 0.35,
  };
}

export function SplashScreen({
  startupProgress,
  statusLabel,
  isAppReady,
  onFinish,
}: SplashScreenProps) {
  const [scene, setScene] = useState<SplashScene>('sunny');
  const [isExiting, setIsExiting] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const rainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rainTargetRef = useRef(0);
  const exitStartedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const triggerExit = useMemo(
    () => () => {
      if (exitStartedRef.current) return;
      exitStartedRef.current = true;
      setIsExiting(true);
      window.setTimeout(() => {
        onFinishRef.current();
      }, EXIT_FADE_MS);
    },
    []
  );

  // Sync reduced motion preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Lock body scrolling while splash is active
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Drive the 5-scene animation timeline
  useEffect(() => {
    if (prefersReducedMotion) {
      setScene('final');
      const timer = window.setTimeout(() => {
        triggerExit();
      }, isAppReady ? 1400 : 2100);
      return () => window.clearTimeout(timer);
    }

    const timers: number[] = [];
    timers.push(window.setTimeout(() => setScene('covering'), SCENE_TIMINGS.covering));
    timers.push(window.setTimeout(() => setScene('rain'), SCENE_TIMINGS.rain));
    timers.push(window.setTimeout(() => setScene('clearing'), SCENE_TIMINGS.clearing));
    timers.push(window.setTimeout(() => setScene('final'), SCENE_TIMINGS.final));
    timers.push(window.setTimeout(() => triggerExit(), SCENE_TIMINGS.exit));

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [prefersReducedMotion, triggerExit, isAppReady]);

  // Update rain intensity target from scene
  useEffect(() => {
    rainTargetRef.current = scene === 'rain' ? 1 : 0;
  }, [scene]);

  // Smooth high-DPI canvas rainfall loop (runs cleanly and tears down on unmount)
  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = rainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let intensity = 0;
    let lastTime = performance.now();

    const width = 360;
    const height = 135;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const drops: RainDrop[] = Array.from({ length: 44 }, () => createRainDrop(width, height, true));

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.6667, 2.2);
      lastTime = now;

      const target = rainTargetRef.current;
      const easeRate = target > intensity ? 0.065 : 0.055;
      intensity += (target - intensity) * easeRate * dt;
      if (Math.abs(target - intensity) < 0.005) intensity = target;

      ctx.clearRect(0, 0, width, height);

      if (intensity > 0.01) {
        ctx.save();
        ctx.lineCap = 'round';

        for (let i = 0; i < drops.length; i += 1) {
          const drop = drops[i];
          drop.y += drop.speed * dt;
          drop.x += drop.drift * dt;

          if (drop.y > height + 16 || drop.x < 24) {
            drops[i] = createRainDrop(width, height, false);
            continue;
          }

          // Soft vertical fade near spawn and bottom mist boundary
          const topFade = Math.min(1, Math.max(0, (drop.y + 8) / 26));
          const bottomFade = Math.min(1, Math.max(0, (height - drop.y) / 36));
          const alpha = drop.alpha * topFade * bottomFade * intensity;
          if (alpha <= 0.01) continue;

          const x2 = drop.x + drop.drift * (drop.length / 4.2);
          const y2 = drop.y + drop.length;

          const grad = ctx.createLinearGradient(drop.x, drop.y, x2, y2);
          grad.addColorStop(0, `rgba(186, 230, 253, 0)`);
          grad.addColorStop(0.55, `rgba(125, 211, 252, ${alpha * 0.9})`);
          grad.addColorStop(1, `rgba(224, 242, 254, ${alpha})`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = drop.thickness;
          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // Tiny glowing splash mote as drops dissipate into mist
          if (drop.y > height - 24 && drop.y < height - 4 && i % 3 === 0) {
            ctx.fillStyle = `rgba(186, 230, 253, ${alpha * 0.55})`;
            ctx.beginPath();
            ctx.arc(x2, y2, 1.35, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  const isOvercast = scene === 'covering' || scene === 'rain';
  const isRaining = scene === 'rain';
  const isFinal = scene === 'final';

  // Cloud glides across to cover the sun in Scene 2 & 3, returns left in Scene 4 & 5
  const cloudTransform = isOvercast
    ? 'translate3d(42px, -11px, 0) scale(1.06)'
    : 'translate3d(0px, 0px, 0) scale(1)';

  // Sun softly dims and pulls back when covered, then blooms bright again
  const sunOpacity = isRaining ? 0.28 : scene === 'covering' ? 0.56 : 1;
  const sunScale = isRaining ? 0.9 : scene === 'covering' ? 0.94 : isFinal ? 1.04 : 1;

  // Progress circle geometry
  const ringSize = 44;
  const strokeWidth = 2.75;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.max(8, Math.min(100, Math.round(startupProgress)));
  const dashOffset = circumference - (clampedProgress / 100) * circumference;

  const metroLetters = ['M', 'E', 'T', 'R', 'O'];
  const weatherLetters = ['W', 'E', 'A', 'T', 'H', 'E', 'R'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Metro Weather starting up"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden select-none transition-all duration-[620ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isExiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'linear-gradient(180deg, #010615 0%, #03112E 32%, #062154 68%, #0B3A85 100%)',
      }}
    >
      {/* Dynamic Atmospheric Mood Veil (slightly deepens during cloud cover & rain) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-[1200ms] ease-in-out"
        style={{
          background:
            'radial-gradient(circle at 52% 40%, rgba(14, 165, 233, 0.14) 0%, rgba(2, 10, 28, 0.52) 60%, rgba(1, 5, 16, 0.68) 100%)',
          opacity: isRaining ? 0.92 : scene === 'covering' ? 0.65 : 0.25,
        }}
      />

      {/* Warm Sunny Halo Backlight behind the central emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[660px] sm:h-[660px] rounded-full transition-all duration-[1300ms] ease-in-out"
        style={{
          background: isOvercast
            ? 'radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, rgba(14, 116, 224, 0.1) 42%, transparent 72%)'
            : 'radial-gradient(circle, rgba(251, 191, 36, 0.18) 0%, rgba(56, 189, 248, 0.16) 38%, rgba(2, 132, 199, 0.06) 58%, transparent 76%)',
          transform: `translate(-50%, -50%) scale(${isFinal ? 1.08 : isRaining ? 0.95 : 1})`,
        }}
      />

      {/* Twinkling Starfield */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-[1100ms]"
        style={{ opacity: isRaining ? 0.42 : scene === 'covering' ? 0.68 : 1 }}
      >
        {STARS.map((star) => (
          <span
            key={star.id}
            className="mw-twinkle absolute rounded-full bg-white"
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                opacity: star.baseOpacity,
                boxShadow:
                  star.size >= 2
                    ? '0 0 8px 1px rgba(186, 230, 253, 0.85)'
                    : '0 0 4px rgba(255, 255, 255, 0.7)',
                '--tw-dur': `${star.dur}s`,
                '--tw-delay': `${star.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Subtle Drifting Atmospheric Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className="mw-particle absolute rounded-full bg-sky-200/70 blur-[0.5px]"
            style={
              {
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                boxShadow: '0 0 10px rgba(125, 211, 252, 0.8)',
                '--p-dur': `${p.dur}s`,
                '--p-delay': `${p.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Upper Corner Wispy Midnight Clouds */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 420"
        preserveAspectRatio="xMidYMin slice"
        className="pointer-events-none absolute inset-x-0 top-0 w-full h-[38vh] max-h-[380px] opacity-75"
      >
        <defs>
          <radialGradient id="mw-wisp-left" cx="20%" cy="20%" r="65%">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#0C2A6A" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#031029" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="mw-wisp-right" cx="85%" cy="32%" r="55%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.46" />
            <stop offset="55%" stopColor="#0D347E" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#031029" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="mw-wispy-drift">
          <ellipse cx="140" cy="40" rx="220" ry="120" fill="url(#mw-wisp-left)" />
          <ellipse cx="290" cy="80" rx="170" ry="85" fill="url(#mw-wisp-left)" />
          <ellipse cx="80" cy="180" rx="160" ry="90" fill="url(#mw-wisp-left)" />
        </g>
        <g className="mw-cloud-bank-right">
          <ellipse cx="1310" cy="120" rx="230" ry="110" fill="url(#mw-wisp-right)" />
          <ellipse cx="1170" cy="185" rx="180" ry="80" fill="url(#mw-wisp-right)" />
          <ellipse cx="1380" cy="260" rx="150" ry="85" fill="url(#mw-wisp-right)" />
        </g>
      </svg>

      {/* Bottom Billowing Cobalt-Blue Horizon Cloud Banks */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 360"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[32vh] max-h-[340px]"
      >
        <defs>
          <linearGradient id="mw-horizon-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#0F47B8" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#051B4D" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="mw-horizon-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93D5FF" stopOpacity="0.92" />
            <stop offset="22%" stopColor="#3B82F6" stopOpacity="0.96" />
            <stop offset="68%" stopColor="#0A3EA0" stopOpacity="1" />
            <stop offset="100%" stopColor="#04163D" stopOpacity="1" />
          </linearGradient>
          <radialGradient id="mw-horizon-glow" cx="50%" cy="100%" r="55%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#062154" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="0" y="0" width="1440" height="360" fill="url(#mw-horizon-glow)" />

        {/* Back drifting bank */}
        <g className="mw-cloud-bank-left" opacity="0.9">
          <path
            d="M-60 360 V185 C20 145 110 150 175 195 C230 145 335 148 395 215 C465 188 555 210 615 268 C705 248 800 262 865 288 C930 220 1030 210 1105 245 C1165 170 1275 162 1350 205 C1400 170 1465 175 1510 205 V360 Z"
            fill="url(#mw-horizon-back)"
          />
        </g>

        {/* Front luminous cobalt cumulus banks framing left and right */}
        <g className="mw-cloud-bank-right">
          <path
            d="M-80 360 V195 C-20 155 58 158 112 205 C165 175 245 190 290 242 C355 215 445 235 495 292 C555 278 615 295 660 322 C735 288 830 288 900 322 C965 242 1068 232 1140 272 C1210 198 1318 188 1395 230 C1435 200 1485 200 1525 225 V360 Z"
            fill="url(#mw-horizon-front)"
          />
        </g>

        {/* Deep foreground base vignette for seamless polish */}
        <rect x="0" y="305" width="1440" height="55" fill="url(#mw-horizon-back)" opacity="0.55" />
      </svg>

      {/* Subtle Skip Button */}
      <button
        type="button"
        onClick={triggerExit}
        className="absolute top-5 right-5 z-20 px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide text-sky-100/80 hover:text-white bg-white/[0.06] hover:bg-white/[0.14] border border-sky-200/20 backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        Skip
      </button>

      {/* Main Centered Composition */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-[540px] px-6 -mt-6">
        {/* Central Animated Sun + Cloud + Orbital Ring Emblem */}
        <div
          className={`relative w-[290px] sm:w-[360px] h-[225px] sm:h-[268px] flex items-center justify-center ${
            !prefersReducedMotion ? 'mw-emblem-float' : ''
          }`}
        >
          {/* Rain Canvas directly beneath the cloud */}
          <canvas
            ref={rainCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[48%] -translate-x-1/2 w-[290px] sm:w-[360px] h-[112px] sm:h-[135px] z-[15]"
          />

          <svg
            viewBox="0 0 400 265"
            className="relative z-10 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              {/* Sun gradients */}
              <radialGradient id="mw-sun-disc" cx="38%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#FFFAD1" />
                <stop offset="45%" stopColor="#FFD32A" />
                <stop offset="85%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </radialGradient>
              <radialGradient id="mw-sun-glow-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FDE047" stopOpacity="0.68" />
                <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>

              {/* Sculpted icy-white to electric-blue cloud gradients */}
              <linearGradient id="mw-cloud-main" x1="0.45" y1="0" x2="0.52" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="28%" stopColor="#E0F4FF" />
                <stop offset="56%" stopColor="#58BDFF" />
                <stop offset="82%" stopColor="#0C78E8" />
                <stop offset="100%" stopColor="#0447B3" />
              </linearGradient>
              <linearGradient id="mw-cloud-storm" x1="0.5" y1="0" x2="0.5" y2="1">
                <stop offset="0%" stopColor="#C7DDF5" stopOpacity="0.82" />
                <stop offset="45%" stopColor="#4F86C6" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#0F2D66" stopOpacity="0.95" />
              </linearGradient>
              <radialGradient id="mw-cloud-rim" cx="42%" cy="18%" r="58%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                <stop offset="65%" stopColor="#BAE6FD" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
              </radialGradient>

              {/* Orbital Swoosh Ring gradients */}
              <linearGradient id="mw-ring-back" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.2" />
                <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.92" />
              </linearGradient>
              <linearGradient id="mw-ring-front" x1="0%" y1="55%" x2="100%" y2="20%">
                <stop offset="0%" stopColor="#0284C7" stopOpacity="0.7" />
                <stop offset="28%" stopColor="#38BDF8" stopOpacity="0.98" />
                <stop offset="62%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="88%" stopColor="#7DD3FC" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.85" />
              </linearGradient>

              {/* Soft glow filters */}
              <filter id="mw-ring-glow" x="-30%" y="-40%" width="160%" height="180%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="mw-cloud-shadow" x="-20%" y="-20%" width="140%" height="150%">
                <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#011238" floodOpacity="0.55" />
              </filter>

              <clipPath id="mw-cloud-clip">
                <path d="M98 192 C72 192 52 172 52 146 C52 122 69 102 93 99 C98 68 125 46 158 46 C188 46 214 66 222 94 C228 92 235 91 242 91 C264 91 282 108 284 130 C301 134 313 149 313 166 C313 181 301 192 285 192 Z" />
              </clipPath>
            </defs>

            {/* 1. Back Orbital Arc (behind Sun & Cloud) */}
            <g className="mw-orbit-breathe">
              <path
                d="M 46 146 A 154 44 0 0 1 354 146"
                fill="none"
                stroke="url(#mw-ring-back)"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.72"
              />
            </g>

            {/* 2. Independent Golden Sun with rotating tapered rays */}
            <g
              style={{
                transformOrigin: '256px 96px',
                transform: `scale(${sunScale})`,
                opacity: sunOpacity,
                transition: 'opacity 1100ms ease-in-out, transform 1200ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Warm outer aura */}
              <circle cx="256" cy="96" r="88" fill="url(#mw-sun-glow-grad)" className="mw-sun-halo" />

              {/* Rotating crisp tapered solar rays */}
              <g transform="translate(256 96)">
                <g className="mw-sun-rays">
                  {SUN_RAYS.map((ray) => (
                    <polygon
                      key={ray.angle}
                      points={`${-ray.w / 2},-52 0,${-52 - ray.len} ${ray.w / 2},-52`}
                      fill="#FFC826"
                      opacity="0.95"
                      transform={`rotate(${ray.angle})`}
                    />
                  ))}
                </g>
              </g>

              {/* Golden Sun Disc */}
              <circle cx="256" cy="96" r="46" fill="url(#mw-sun-disc)" />
              <circle
                cx="256"
                cy="96"
                r="45.2"
                fill="none"
                stroke="#FFF7B2"
                strokeWidth="1.4"
                opacity="0.65"
              />
            </g>

            {/* 3. Independent Sculpted Cloud (glides across sun in Scenes 2 & 3) */}
            <g
              filter="url(#mw-cloud-shadow)"
              style={{
                transform: cloudTransform,
                transformOrigin: '185px 128px',
                transition: 'transform 1450ms cubic-bezier(0.32, 0.04, 0.24, 1)',
              }}
            >
              {/* Base vibrant icy-blue-white cloud */}
              <path
                d="M98 192 C72 192 52 172 52 146 C52 122 69 102 93 99 C98 68 125 46 158 46 C188 46 214 66 222 94 C228 92 235 91 242 91 C264 91 282 108 284 130 C301 134 313 149 313 166 C313 181 301 192 285 192 Z"
                fill="url(#mw-cloud-main)"
              />

              {/* Inner soft sculpted lobe highlights */}
              <g clipPath="url(#mw-cloud-clip)">
                <ellipse cx="148" cy="74" rx="58" ry="38" fill="url(#mw-cloud-rim)" />
                <ellipse cx="94" cy="126" rx="40" ry="30" fill="url(#mw-cloud-rim)" opacity="0.72" />
                <ellipse cx="238" cy="118" rx="40" ry="26" fill="url(#mw-cloud-rim)" opacity="0.65" />

                {/* Subtle cool rain-cloud shade overlay during Scenes 2 & 3 */}
                <rect
                  x="40"
                  y="38"
                  width="290"
                  height="170"
                  fill="url(#mw-cloud-storm)"
                  style={{
                    opacity: isRaining ? 0.68 : scene === 'covering' ? 0.34 : 0,
                    transition: 'opacity 1050ms ease-in-out',
                  }}
                />

                {/* Soft glowing blue under-lighting bounce during rain */}
                <ellipse
                  cx="182"
                  cy="194"
                  rx="118"
                  ry="22"
                  fill="#7DD3FC"
                  style={{
                    opacity: isRaining ? 0.35 : 0.08,
                    transition: 'opacity 900ms ease-in-out',
                  }}
                />
              </g>

              {/* Crisp specular top rim outline */}
              <path
                d="M98 192 C72 192 52 172 52 146 C52 122 69 102 93 99 C98 68 125 46 158 46 C188 46 214 66 222 94 C228 92 235 91 242 91 C264 91 282 108 284 130 C301 134 313 149 313 166 C313 181 301 192 285 192 Z"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                opacity="0.58"
              />
            </g>

            {/* 4. Front Luminous Orbital Swoosh Arc (in front of cloud) */}
            <g className="mw-orbit-breathe" filter="url(#mw-ring-glow)">
              <path
                d="M 46 146 A 154 44 0 0 0 354 146"
                fill="none"
                stroke="url(#mw-ring-front)"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              {/* Razor-bright white core swoosh highlight */}
              <path
                d="M 74 166 Q 205 204 344 150"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.92"
              />
              {/* Animated moving light glint around the front arc */}
              <path
                d="M 46 146 A 154 44 0 0 0 354 146"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="4.2"
                strokeLinecap="round"
                className="mw-orbit-glint"
                opacity="0.88"
              />
            </g>
          </svg>
        </div>

        {/* Animated Brand Wordmark */}
        <div className="relative flex flex-col items-center -mt-3 sm:-mt-4 text-center overflow-hidden px-4 py-1">
          {/* Specular light sweep across the wordmark */}
          <div
            aria-hidden="true"
            className="mw-wordmark-sweep pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/35 to-transparent z-20"
          />

          <h1 className="font-display flex flex-col items-center leading-[0.94] uppercase">
            {/* METRO — italic bold pure white */}
            <span
              aria-label="METRO"
              className="text-[46px] sm:text-[62px] font-black italic tracking-[0.04em] text-white"
              style={{ textShadow: '0 6px 26px rgba(56, 189, 248, 0.32)' }}
            >
              {metroLetters.map((char, i) => (
                <span
                  key={`m-${char}-${i}`}
                  className="mw-letter"
                  style={{ '--letter-delay': `${240 + i * 75}ms` } as React.CSSProperties}
                >
                  {char}
                </span>
              ))}
            </span>

            {/* WEATHER — italic bold sky-to-electric-blue gradient */}
            <span
              aria-label="WEATHER"
              className="text-[42px] sm:text-[56px] font-black italic tracking-[0.03em]"
              style={{ filter: 'drop-shadow(0 6px 20px rgba(14, 165, 233, 0.35))' }}
            >
              {weatherLetters.map((char, i) => (
                <span
                  key={`w-${char}-${i}`}
                  className="mw-letter bg-gradient-to-b from-[#9AE6FF] via-[#38BDF8] to-[#0A84FF] bg-clip-text text-transparent pr-[0.04em]"
                  style={{ '--letter-delay': `${560 + i * 68}ms` } as React.CSSProperties}
                >
                  {char}
                </span>
              ))}
            </span>
          </h1>

          {/* Tapered glowing blue swoosh underline */}
          <svg
            aria-hidden="true"
            viewBox="0 0 320 18"
            className="mw-swoosh-reveal w-[210px] sm:w-[270px] h-4 mt-1.5"
          >
            <defs>
              <linearGradient id="mw-underline-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0" />
                <stop offset="28%" stopColor="#38BDF8" stopOpacity="0.88" />
                <stop offset="50%" stopColor="#E0F2FE" stopOpacity="1" />
                <stop offset="72%" stopColor="#38BDF8" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M 10 14 Q 160 1 310 14 Q 160 8 10 14 Z" fill="url(#mw-underline-grad)" />
          </svg>

          {/* Tagline */}
          <p className="mw-tagline-reveal mt-2.5 text-[13px] sm:text-[15px] font-light italic tracking-[0.24em] text-sky-50/95">
            Check &bull; Plan &bull; Stay Ready
          </p>
        </div>

        {/* Minimal Glowing Blue Circular Loading Indicator (reflects actual startup work) */}
        <div
          className={`mt-9 sm:mt-11 flex flex-col items-center gap-2.5 transition-opacity duration-500 ${
            isFinal ? 'opacity-65' : 'opacity-100'
          }`}
          aria-live="polite"
        >
          <div className="relative w-11 h-11 flex items-center justify-center">
            {/* Soft blue ambient ring glow */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-sky-400/20 blur-md"
            />
            <svg width={ringSize} height={ringSize} className="-rotate-90">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="rgba(125, 211, 252, 0.22)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#38BDF8"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
                style={{ filter: 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.85))' }}
              />
            </svg>
            <span className="absolute text-[10px] font-semibold text-sky-100 tabular-nums">
              {clampedProgress}%
            </span>
          </div>
          <p className="text-[11px] font-medium tracking-wider text-sky-100/75">
            {statusLabel}
          </p>
        </div>
      </div>
    </div>
  );
}
