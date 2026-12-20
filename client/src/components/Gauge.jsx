export default function Gauge({ pct, color, label }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const p = Math.min(100, Math.max(0, pct || 0));
  return (
    <div className="relative h-20 w-20 shrink-0">
      <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" stroke="#3B342C" strokeWidth="7" />
        <circle
          cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (p / 100) * c}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-bold tabular-nums text-ink">{Math.round(p)}<span className="text-[12px] text-muted">%</span></span>
        <span className="text-[10px] tracking-[0.18em] text-muted uppercase">{label}</span>
      </div>
    </div>
  );
}
