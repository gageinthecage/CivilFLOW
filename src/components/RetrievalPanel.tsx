"use client";

import type { RetrievedChunk } from "@/lib/types";
import ScoreBar from "./ScoreBar";

const CATEGORY_LABEL: Record<string, string> = {
  spec: "Spec",
  clause: "Clause",
  "cost-code": "Cost code",
  exemplar: "Exemplar",
  project: "Project",
};

/** The evidence the draft was grounded in — ranked chunks with hybrid scores. */
export default function RetrievalPanel({
  chunks,
  highlightSid,
}: {
  chunks: RetrievedChunk[];
  highlightSid?: string | null;
}) {
  if (chunks.length === 0) {
    return (
      <div className="rounded-lg border border-ink-700 bg-ink-800 p-4 text-sm text-ink-400">
        No sources retrieved — the knowledge base appears to be empty.
      </div>
    );
  }
  const maxFused = Math.max(...chunks.map((c) => c.fusedScore));

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-800 p-4">
      <div className="flex items-baseline justify-between">
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          Retrieved sources · hybrid BM25 + vector · RRF fused
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {chunks.map((chunk) => (
          <details
            key={chunk.id}
            id={`source-${chunk.sid}`}
            open={highlightSid === chunk.sid}
            className={`group rounded-md border transition-colors ${
              highlightSid === chunk.sid
                ? "border-accent/60 bg-accent/5"
                : "border-ink-700 bg-ink-850"
            }`}
          >
            <summary className="cursor-pointer list-none px-3 py-2.5 [&::-webkit-details-marker]:hidden">
              <div className="flex items-center gap-2">
                <span className="rounded border border-accent/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
                  {chunk.sid}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-100">
                  {chunk.docTitle}
                </span>
                <span className="rounded bg-ink-700 px-1.5 py-0.5 font-mono text-[10px] text-ink-300">
                  {CATEGORY_LABEL[chunk.category] ?? chunk.category}
                </span>
              </div>
              <div className="mt-2">
                <ScoreBar
                  value={chunk.fusedScore}
                  max={maxFused}
                  label={chunk.fusedScore.toFixed(4)}
                />
              </div>
              <div className="mt-1 flex gap-4 font-mono text-[10px] text-ink-500">
                <span>bm25 {chunk.bm25Score.toFixed(2)}</span>
                <span>cos {chunk.vectorScore.toFixed(3)}</span>
                <span className="truncate">{chunk.source}</span>
              </div>
            </summary>
            <div className="border-t border-ink-700 px-3 py-2.5 text-xs leading-relaxed whitespace-pre-wrap text-ink-300">
              {chunk.text}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
