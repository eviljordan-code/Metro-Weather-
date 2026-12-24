import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  accentClass?: string;
  onBackHome?: () => void;
  action?: ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  icon,
  accentClass = 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/20',
  onBackHome,
  action,
}: PageHeaderProps) {
  return (
    <div className="w-full min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
      <div className="flex items-start gap-3 min-w-0">
        <span
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${accentClass}`}
          aria-hidden="true"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
              {title}
            </h1>
          </div>
          {subtitle && (
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400 leading-snug">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:shrink-0 pl-[52px] sm:pl-0">
        {action}
        {onBackHome && (
          <a
            href="/"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onBackHome();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Home</span>
          </a>
        )}
      </div>
    </div>
  );
}
