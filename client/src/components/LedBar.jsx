/** Medidor LED segmentado: o dado está no nº de segmentos acesos. */
export default function LedBar({ pct, litClass = 'bg-accent', segments = 28 }) {
  const lit = Math.round((Math.min(100, Math.max(0, pct || 0)) / 100) * segments);
  return (
    <div className="flex gap-[3px]" aria-hidden>
      {Array.from({ length: segments }, (_, i) => (
        <span
          key={i}
          className={`h-3 flex-1 rounded-[2px] transition-colors duration-300 ${
            i < lit ? litClass : 'bg-panel2'
          }`}
          style={i < lit ? { opacity: 0.55 + 0.45 * (i / segments) } : undefined}
        />
      ))}
    </div>
  );
}
