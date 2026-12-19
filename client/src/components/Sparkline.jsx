export default function Sparkline({ values, color, id }) {
  if (values.length < 2) return <div className="h-10" />;
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${30 - (Math.min(100, v) / 100) * 27 - 1}`)
    .join(' ');
  return (
    <svg className="h-10 w-full" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`${pts} 100,32 0,32`} fill={`url(#${id})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
