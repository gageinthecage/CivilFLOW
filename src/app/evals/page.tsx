"use client";

import { useState } from "react";
import StatTile from "@/components/StatTile";
import type { EvalSummary } from "@/lib/types";

export default function EvalsPage() {
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<EvalSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/evals", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Eval run failed");
      setSummary(data as EvalSummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Eval run failed");
    } finally {
      setRunning(false);
    }
  };

  const pct = (x: number) => `${Math.round(x * 100)}%`;

  return (
    <div className="px-6 py-8 lg:px-10">
      <header className="mb-6">
        <div className="font-mono text-[11px] uppercase tracking-widest text-steel">
          Eval harness · trust, but verify
        </div>
        <h1 className="mt-1 font-display text-4xl font-bold tracking-wide">
          Golden-Set Evals
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-300">
          A RAG product is only as good as its retrieval — so CivilFLOW ships with a
          golden set of realistic field queries and measures the pipeline on every
          run: <span className="text-ink-100">hit@K</span> (did the retriever surface
          the right corpus documents?), <span className="text-ink-100">MRR</span> (how
          high did they rank?), <span className="text-ink-100">citation coverage</span>{" "}
          (is the composed draft actually grounded?), and{" "}
          <span className="text-ink-100">schema validity</span>. The generation half
          runs the deterministic engine so results are reproducible and free; in Live
          Mode an LLM-as-judge pass scores a sample of drafts on top.
        </p>
      </header>

      <button
        onClick={run}
        disabled={running}
        className="rounded-md bg-accent px-5 py-2.5 font-display text-sm font-semibold uppercase tracking-wider text-ink-950 transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-40"
      >
        {running ? "Running suite…" : "Run eval suite"}
      </button>

      {error && (
        <div className="mt-4 rounded-lg border border-crit/50 bg-crit/10 px-4 py-3 text-sm">
          <span className="font-semibold text-crit">✕ Error:</span> {error}
        </div>
      )}

      {summary && (
        <>
          <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatTile
              label="Cases passed"
              value={`${summary.passed}/${summary.totalCases}`}
              tone={summary.passed === summary.totalCases ? "good" : "warn"}
            />
            <StatTile label={`Hit @ ${summary.k}`} value={pct(summary.hitRateAtK)} sub="retrieval recall" />
            <StatTile label="MRR" value={summary.mrr.toFixed(3)} sub="mean reciprocal rank" />
            <StatTile label="Citation coverage" value={pct(summary.avgCitationCoverage)} sub="grounded sections" />
            <StatTile label="Schema valid" value={pct(summary.schemaPassRate)} sub="structural checks" />
          </section>

          {summary.judge && (
            <section className="mt-4 rounded-lg border border-good/40 bg-good/10 px-4 py-3 text-sm">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-good">
                LLM-as-judge ({summary.judge.model})
              </span>
              <div className="mt-1 text-ink-100">
                Average score {summary.judge.avgScore.toFixed(1)}/5 · {summary.judge.notes}
              </div>
            </section>
          )}

          <section className="mt-6 overflow-x-auto rounded-lg border border-ink-700 bg-ink-800">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-700 font-mono text-[10px] uppercase tracking-widest text-ink-400">
                  <th className="px-4 py-3">Case</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Retrieval</th>
                  <th className="px-4 py-3">RR</th>
                  <th className="px-4 py-3">Coverage</th>
                  <th className="px-4 py-3">Schema</th>
                  <th className="px-4 py-3">Result</th>
                </tr>
              </thead>
              <tbody>
                {summary.results.map((r) => (
                  <tr key={r.caseId} className="border-b border-ink-750 last:border-0">
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink-100">{r.name}</div>
                      <div className="font-mono text-[10px] text-ink-500">{r.caseId}</div>
                      {r.missedDocIds.length > 0 && (
                        <div className="mt-1 font-mono text-[10px] text-warn">
                          missed: {r.missedDocIds.join(", ")}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] uppercase text-ink-300">
                      {r.docType}
                    </td>
                    <td className="px-4 py-3">
                      {r.retrievalHit ? (
                        <span className="font-semibold text-good">✓ hit</span>
                      ) : (
                        <span className="font-semibold text-crit">✕ miss</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-ink-200">
                      {r.reciprocalRank.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-ink-200">
                      {Math.round(r.citationCoverage * 100)}%
                    </td>
                    <td className="px-4 py-3">
                      {r.schemaValid ? (
                        <span className="text-good">✓</span>
                      ) : (
                        <span className="text-crit">✕</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          r.passed ? "bg-good/15 text-good" : "bg-crit/15 text-crit"
                        }`}
                      >
                        {r.passed ? "PASS" : "FAIL"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
