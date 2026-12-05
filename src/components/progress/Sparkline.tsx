/** A small trend line with no axes: scales to fill its box. One value shows as a dot. */
export default function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length === 0) return null;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  // A 100 × 32 box, 2 units of padding so the stroke and end dot aren't clipped.
  const point = (v: number, i: number) => {
    const x = values.length === 1 ? 50 : 2 + (i / (values.length - 1)) * 96;
    const y = 30 - ((v - min) / span) * 28;
    return { x, y };
  };
  const points = values.map(point);
  const last = points.at(-1)!;
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label={label} className="w-full h-10 overflow-visible">
      {points.length > 1 && (
        <polyline
          points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {/* The end dot: a zero-length line with a round cap stays round however the box is stretched. */}
      <line
        data-testid="sparkline-end"
        x1={last.x} y1={last.y} x2={last.x} y2={last.y}
        stroke="var(--primary)"
        strokeWidth={7}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
