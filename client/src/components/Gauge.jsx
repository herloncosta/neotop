export default function Gauge({ pct, color, label }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const p = Math.min(100, Math.max(0, pct || 0));
  return (
    <div className="relative h-20 w-20 shrink-0">
      <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" stroke="#1e293b" strokeWidth="7" />
        <circle
          cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (p / 100) * c}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold tabular-nums text-slate-50">{Math.round(p)}<span className="text-[11px] text-slate-400">%</span></span>
        <span className="text-[9px] tracking-[0.18em] text-slate-400 uppercase">{label}</span>
      </div>
    </div>
  );
}
