export default function MarketingLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="skeleton h-4 w-28" />
      <div className="skeleton mt-5 h-12 w-2/3 max-w-xl" />
      <div className="skeleton mt-3 h-4 w-full max-w-lg" />
      <div className="skeleton mt-3 h-4 w-4/5 max-w-md" />
      <div className="mt-8 flex gap-3">
        <div className="skeleton h-11 w-40 rounded-xl" />
        <div className="skeleton h-11 w-32 rounded-xl" />
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton h-28" />
        ))}
      </div>
      <div className="skeleton mt-8 aspect-[16/8] w-full rounded-2xl" />
    </div>
  );
}
