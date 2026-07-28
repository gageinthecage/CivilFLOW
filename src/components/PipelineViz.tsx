"use client";

import { useEffect, useState } from "react";
import type { StageTiming } from "@/lib/types";
import ScoreBar from "./ScoreBar";

const PLANNED_STAGES = ["Guardrails", "Retrieve", "Assemble prompt", "Generate", "Validate"];

/**
 * While a request is in flight, walk the planned pipeline stages with a pulse.
 * Once the server responds, replace the animation with the *measured* stage
 * timings — the point is to show the real pipeline, not a loading spinner.
 */
export default function PipelineViz({
  pending,
  timings,
}: {
  pending: boolean;
  timings: StageTiming[] | null;
}) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!pending) {
      setActiveIdx(0);
      return;
    }
    const timer = setInterval(() => {
      // Hold on "Generate" — it dominates wall-clock in Live Mode.
      setActiveIdx((i) => Math.min(i + 1, PLANNED_STAGES.length - 2));
    }, 650);
    return () => clearInterval(timer);
  }, [pending]);

  if (!pending && !timings) return null;

  if (pending) {
    return (
      <div className="rounded-lg border border-ink-700 bg-ink-800 p-4">
        <PanelLabel>Pipeline</PanelLabel>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {PLANNED_STAGES.map((stage, i) => (
            <span key={stage} className="flex items-center gap-2">
              <span
                className={`rounded border px-2.5 py-1 font-mono text-[11px] tracking-wide ${
                  i === activeIdx
                    ? "stage-active border-accent/70 bg-accent/10 text-accent"
                    : i < activeIdx
                      ? "border-ink-600 bg-ink-750 text-ink-200"
                      : "border-ink-700 text-ink-500"
                }`}
              >
                {stage}
              </span>
              {i < PLANNED_STAGES.length - 1 && (
                <span className="text-ink-600">→</span>
              )}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const maxMs = Math.max(...timings!.map((t) => t.ms), 1);
  const totalMs = timings!.reduce((a, t) => a + t.ms, 0);

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-800 p-4">
      <div className="flex items-baseline justify-between">
        <PanelLabel>Pipeline · measured</PanelLabel>
        <span className="font-mono text-[11px] text-ink-300">{totalMs} ms total</span>
      </div>
      <div className="mt-3 space-y-2">
        {timings!.map((t) => (
          <div key={t.stage} className="grid grid-cols-[130px_1fr] items-center gap-3">
            <div>
              <div className="truncate text-xs font-medium text-ink-200">{t.stage}</div>
              {t.detail && (
                <div className="truncate font-mono text-[10px] text-ink-500">{t.detail}</div>
              )}
            </div>
            <ScoreBar value={t.ms} max={maxMs} label={`${t.ms} ms`} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PanelLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
      {children}
    </div>
  );
}
