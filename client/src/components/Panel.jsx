export default function Panel({ icon: Icon, iconClass, title, right, children, className = '' }) {
  return (
    <section className={`relative overflow-hidden rounded-xl border border-line bg-panel p-3 shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${className}`}>
      <header className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.22em] text-soft uppercase">
          <span className="rounded-md border border-line bg-panel2 p-1.5">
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
