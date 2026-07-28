import type { GenerateResult } from "@/lib/types";

/** Mode, model, spend, latency, and grounding coverage for one generation. */
export default function TelemetryBar({ result }: { result: GenerateResult }) {
  const totalMs = result.timings.reduce((a, t) => a + t.ms, 0);
  const coverage = Math.round(result.guardrails.citationCoverage * 100);

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-800 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded px-2 py-1 font-mono text-[11px] font-semibold tracking-wider ${
            result.mode === "live"
              ? "bg-good/15 text-good"
              : "bg-steel/15 text-steel"
          }`}
        >
          {result.mode === "live" ? "● LIVE — Claude API" : "● DEMO — deterministic engine"}
        </span>
        {result.model && (
          <span className="rounded bg-ink-700 px-2 py-1 font-mono text-[11px] text-ink-200">
            {result.model}
          </span>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        <Metric label="Latency" value={`${totalMs} ms`} />
        <Metric label="Grounding" value={`${coverage}%`} sub="sections cited" />
        <Metric
          label="Tokens"
          value={
            result.usage
              ? `${result.usage.inputTokens.toLocaleString()} / ${result.usage.outputTokens.toLocaleString()}`
              : "—"
          }
          sub={result.usage ? "in / out" : "no API spend"}
        />
        <Metric
          label="Cost"
          value={result.usage ? `$${result.usage.costUsd.toFixed(4)}` : "$0.00"}
        />
      </dl>

      {result.guardrails.inputFlags.length > 0 && (
        <div className="mt-3 rounded border border-warn/40 bg-warn/10 px-3 py-2 text-xs text-ink-200">
          <span className="font-semibold text-warn">⚠ Guardrails:</span>{" "}
          {result.guardrails.inputFlags.join(" · ")}
        </div>
      )}
      {result.guardrails.invalidCitations.length > 0 && (
        <div className="mt-2 rounded border border-crit/40 bg-crit/10 px-3 py-2 text-xs text-ink-200">
          <span className="font-semibold text-crit">✕ Hallucinated citations stripped:</span>{" "}
          {result.guardrails.invalidCitations.join(", ")}
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-400">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink-100">{value}</dd>
      {sub && <dd className="text-[10px] text-ink-500">{sub}</dd>}
    </div>
  );
}
