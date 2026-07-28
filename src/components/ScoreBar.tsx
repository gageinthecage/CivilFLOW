/**
 * Single-hue magnitude bar (accent), per the dataviz method: thin mark,
 * rounded data end, value rendered as text in ink tokens beside it.
 */
export default function ScoreBar({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${Math.max(pct * 100, value > 0 ? 4 : 0)}%` }}
        />
      </div>
      {label !== undefined && (
        <span className="w-14 text-right font-mono text-[11px] text-ink-300">{label}</span>
      )}
    </div>
  );
}
