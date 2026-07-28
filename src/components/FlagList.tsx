import type { ReviewFlag } from "@/lib/types";

const TONE: Record<
  ReviewFlag["severity"],
  { border: string; text: string; icon: string }
> = {
  info: { border: "border-steel/40", text: "text-steel", icon: "ℹ" },
  warning: { border: "border-warn/40", text: "text-warn", icon: "⚠" },
  critical: { border: "border-crit/50", text: "text-crit", icon: "✕" },
};

/** Human-in-the-loop checklist: what a reviewer must confirm before issuing. */
export default function FlagList({ flags }: { flags: ReviewFlag[] }) {
  return (
    <div className="rounded-lg border border-ink-700 bg-ink-800 p-4">
      <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
        Review before issuing · human-in-the-loop
      </div>
      {flags.length === 0 ? (
        <div className="mt-3 text-sm text-ink-300">
          <span className="font-semibold text-good">✓ No flags.</span> The engine found
          nothing requiring reviewer attention — still read it before it goes out.
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {flags.map((flag, i) => {
            const tone = TONE[flag.severity] ?? TONE.info;
            return (
              <li
                key={i}
                className={`rounded border ${tone.border} bg-ink-850 px-3 py-2`}
              >
                <div className={`font-mono text-[10px] uppercase tracking-widest ${tone.text}`}>
                  {tone.icon} {flag.severity} · {flag.field}
                </div>
                <div className="mt-1 text-xs leading-relaxed text-ink-200">{flag.note}</div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
