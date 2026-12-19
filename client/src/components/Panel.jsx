export default function Panel({ icon: Icon, iconClass, title, right, children, className = '' }) {
  return (
    <section className={`relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 p-3 shadow-[0_8px_30px_rgba(0,0,0,0.35)] ${className}`}>
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/40 to-transparent" aria-hidden />
      <header className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.22em] text-slate-300 uppercase">
          <span className="rounded-md border border-slate-700/70 bg-slate-800/80 p-1.5">
            <Icon className={iconClass} size={14} aria-hidden />
          </span>
          {title}
        </h2>
        {right}
      </header>
      {children}
    </section>
  );
}
