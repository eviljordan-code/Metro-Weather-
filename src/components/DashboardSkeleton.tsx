export function DashboardSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Loading weather forecast">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-2xl bg-slate-200 dark:bg-slate-800/80 h-[296px]" />
        <div className="lg:col-span-4 rounded-2xl bg-slate-200 dark:bg-slate-800/80 h-[296px]" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="rounded-xl bg-slate-200 dark:bg-slate-800/80 h-[108px]" />
        ))}
      </div>

      <div className="rounded-2xl bg-slate-200 dark:bg-slate-800/80 h-[230px]" />
      <div className="rounded-2xl bg-slate-200 dark:bg-slate-800/80 h-[380px]" />
    </div>
  );
}
