export default function GameLoading() {
  return (
    <div className="space-y-4 animate-rise" aria-busy="true" aria-live="polite">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="skeleton h-12 w-12" />
          <div className="space-y-2">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-6 w-48" />
            <div className="skeleton h-3 w-36" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="skeleton h-7 w-24 rounded-full" />
          <div className="skeleton h-7 w-24 rounded-full" />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="skeleton aspect-[16/9] w-full rounded-2xl sm:aspect-[24/11]" />
          <div className="panel p-4">
            <div className="skeleton mb-3 h-4 w-40" />
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="skeleton h-16" />
              <div className="skeleton h-16" />
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="panel space-y-3 p-4">
            <div className="skeleton h-4 w-32" />
            <div className="skeleton h-20" />
            <div className="skeleton h-9 w-full" />
          </div>
          <div className="panel space-y-3 p-4">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton h-24" />
          </div>
        </div>
      </div>
      <p className="text-center text-[11px] uppercase tracking-[0.24em] text-mist/60">chamando os peixinhos…</p>
    </div>
  );
}
