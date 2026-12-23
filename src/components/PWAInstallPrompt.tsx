import { useEffect } from 'react';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  RefreshCw,
  Share,
  X,
} from 'lucide-react';

interface PWAInstallPromptProps {
  isOpen: boolean;
  canPromptNatively: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  onInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onDismiss: () => void;
}

export function PWAInstallPrompt({
  isOpen,
  canPromptNatively,
  isIOS,
  isAndroid,
  onInstall,
  onDismiss,
}: PWAInstallPromptProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  const showNativeInstall = canPromptNatively;
  const showIOSGuide = !showNativeInstall && isIOS;
  const showAndroidGuide = !showNativeInstall && !showIOSGuide && isAndroid;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-4 sm:p-6 bg-[#010615]/65 backdrop-blur-sm animate-[mw-fade-in_240ms_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-heading"
      onClick={onDismiss}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl overflow-hidden border border-sky-400/25 bg-gradient-to-b from-[#081A3D] via-[#05122B] to-[#030B1D] text-slate-100 shadow-2xl shadow-black/60 p-5 sm:p-6 animate-[mw-modal-in_320ms_cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle top atmospheric glow matching Metro Weather splash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-48 h-48 rounded-full bg-sky-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-44 h-44 rounded-full bg-blue-600/15 blur-3xl"
        />

        {/* Close button */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss install prompt"
          className="absolute top-3.5 right-3.5 inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand Logo & Heading */}
        <div className="relative flex items-center gap-3.5 pr-8">
          <img
            src="/pwa-192x192.png"
            alt="Metro Weather app icon"
            width={56}
            height={56}
            className="w-14 h-14 rounded-2xl shadow-lg shadow-sky-950/70 ring-1 ring-white/15 shrink-0"
          />
          <div className="min-w-0">
            <h2
              id="pwa-install-heading"
              className="font-display text-lg font-bold text-white tracking-tight leading-snug"
            >
              Install Metro Weather
            </h2>
            <p className="text-[11px] font-medium text-sky-300/90 italic tracking-wide">
              Check &bull; Plan &bull; Stay Ready
            </p>
          </div>
        </div>

        {/* Description */}
        <p className="relative mt-4 text-sm text-slate-200/90 leading-relaxed">
          Get instant access to weather forecasts, live conditions and Metro AI directly from your home screen.
        </p>

        {/* iOS Safari Visual Guide */}
        {showIOSGuide && (
          <div className="relative mt-4 rounded-xl bg-white/[0.06] border border-white/10 p-3.5 space-y-3">
            <p className="text-xs font-semibold text-sky-300">
              How to install on iPhone or iPad (Safari):
            </p>
            <ol className="space-y-2.5 text-xs text-slate-100">
              <li className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 shrink-0">
                  <Share className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>
                  1. Tap the <strong className="text-white">Share</strong> button in Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 shrink-0">
                  <PlusSquare className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>
                  2. Select <strong className="text-white">&ldquo;Add to Home Screen&rdquo;</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-300 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>
                  3. Confirm by tapping <strong className="text-white">&ldquo;Add&rdquo;</strong>.
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Android Menu Fallback Guidance (only shown if opened manually before browser emits beforeinstallprompt) */}
        {showAndroidGuide && (
          <div className="relative mt-4 rounded-xl bg-white/[0.06] border border-white/10 p-3.5 space-y-3">
            <p className="text-xs font-semibold text-sky-300">
              Install from your Android browser menu:
            </p>
            <ol className="space-y-2.5 text-xs text-slate-100">
              <li className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 shrink-0">
                  <MoreVertical className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>
                  1. Tap the <strong className="text-white">menu icon (⋮)</strong> in your browser.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 shrink-0">
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>
                  2. Tap <strong className="text-white">&ldquo;Install app&rdquo;</strong> or{' '}
                  <strong className="text-white">&ldquo;Add to Home screen&rdquo;</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-300 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>
                  3. Confirm by tapping <strong className="text-white">&ldquo;Install&rdquo;</strong>.
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Generic Desktop Guidance if opened manually when prompt event is unavailable */}
        {!showNativeInstall && !showIOSGuide && !showAndroidGuide && (
          <div className="relative mt-4 rounded-xl bg-white/[0.06] border border-white/10 p-3.5 text-xs text-slate-200 leading-relaxed">
            To install Metro Weather on your device, look for the <strong className="text-white">Install</strong> icon in your browser&apos;s address bar or open your browser menu and select <strong className="text-white">Install Metro Weather</strong>.
          </div>
        )}

        {/* Action Buttons */}
        <div className="relative mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={onDismiss}
            className="flex-1 h-11 px-4 rounded-xl border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] text-sm font-medium text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Maybe Later
          </button>

          {showNativeInstall && (
            <button
              type="button"
              onClick={() => void onInstall()}
              className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-[#020A1E] text-sm font-bold shadow-lg shadow-sky-500/25 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface PWAUpdateToastProps {
  visible: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}

export function PWAUpdateToast({ visible, onUpdate, onDismiss }: PWAUpdateToastProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-[85] rounded-2xl border border-sky-400/30 bg-[#071636]/95 backdrop-blur-md text-slate-100 shadow-2xl shadow-black/45 p-4 flex items-center gap-3 animate-[mw-modal-in_260ms_cubic-bezier(0.16,1,0.3,1)]"
    >
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 shrink-0">
        <RefreshCw className="w-4 h-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">Update available</p>
        <p className="text-xs text-slate-300">Reload to get the latest version of Metro Weather.</p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onUpdate}
          className="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#020A1E] text-xs font-bold transition-colors whitespace-nowrap"
        >
          Update
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss update notification"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function PWAInstalledToast({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-xs z-[85] rounded-2xl border border-emerald-400/35 bg-[#062129]/95 backdrop-blur-md text-emerald-50 shadow-2xl shadow-black/40 px-4 py-3 flex items-center gap-2.5 animate-[mw-modal-in_260ms_cubic-bezier(0.16,1,0.3,1)]"
    >
      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
      <p className="text-xs font-medium">Metro Weather installed on your device.</p>
    </div>
  );
}
