"use client";

import { useState } from "react";
import { DOC_TYPES } from "@/lib/docTypes";
import type { DocTypeId, GenerateResult } from "@/lib/types";
import DraftViewer from "./DraftViewer";
import FlagList from "./FlagList";
import PipelineViz from "./PipelineViz";
import RetrievalPanel from "./RetrievalPanel";
import TelemetryBar from "./TelemetryBar";

/**
 * The drafting workspace: config-driven form → generation pipeline → results.
 * One component serves all three document types; everything specific to a
 * document lives in its DocTypeConfig.
 */
export default function DocumentStudio({ docTypeId }: { docTypeId: DocTypeId }) {
  const config = DOC_TYPES[docTypeId];
  const [values, setValues] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [highlightSid, setHighlightSid] = useState<string | null>(null);

  const setField = (key: string, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const loadSample = (values: Record<string, string>) => {
    setValues(values);
    setError(null);
  };

  const generate = async () => {
    setPending(true);
    setError(null);
    setResult(null);
    setHighlightSid(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docType: docTypeId, input: values }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      setResult(data as GenerateResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setPending(false);
    }
  };

  const onCiteClick = (sid: string) => {
    setHighlightSid(sid);
    document
      .getElementById(`source-${sid}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const missingRequired = config.fields.some(
    (f) => f.required && !values[f.key]?.trim()
  );

  return (
    <div className="space-y-5">
      {/* ── Input form ── */}
      <div className="rounded-lg border border-ink-700 bg-ink-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
            Project input
          </div>
          <div className="flex flex-wrap gap-2">
            {config.samples.map((sample) => (
              <button
                key={sample.label}
                onClick={() => loadSample(sample.values)}
                className="rounded border border-ink-600 px-2.5 py-1 text-xs text-ink-300 transition-colors hover:border-accent/50 hover:text-accent"
              >
                ⚡ {sample.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {config.fields.map((field) => {
            const common =
              "w-full rounded-md border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 focus:border-accent/60 focus:outline-none";
            return (
              <label
                key={field.key}
                className={field.half ? "" : "sm:col-span-2"}
              >
                <span className="mb-1.5 block text-xs font-medium text-ink-300">
                  {field.label}
                  {field.required && <span className="text-accent"> *</span>}
                </span>
                {field.kind === "textarea" ? (
                  <textarea
                    rows={4}
                    className={common}
                    placeholder={field.placeholder}
                    value={values[field.key] ?? ""}
                    onChange={(e) => setField(field.key, e.target.value)}
                  />
                ) : field.kind === "select" ? (
                  <select
                    className={common}
                    value={values[field.key] ?? ""}
                    onChange={(e) => setField(field.key, e.target.value)}
                  >
                    <option value="">Select…</option>
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className={common}
                    placeholder={field.placeholder}
                    value={values[field.key] ?? ""}
                    onChange={(e) => setField(field.key, e.target.value)}
                  />
                )}
              </label>
            );
          })}
        </div>

        <div className="mt-5 flex items-center gap-4">
          <button
            onClick={generate}
            disabled={pending || missingRequired}
            className="rounded-md bg-accent px-5 py-2.5 font-display text-sm font-semibold uppercase tracking-wider text-ink-950 transition-all hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending ? "Drafting…" : `Draft ${config.shortName}`}
          </button>
          {missingRequired && !pending && (
            <span className="text-xs text-ink-400">
              Fill the required fields (or load a sample).
            </span>
          )}
        </div>
      </div>

      {/* ── Pipeline state ── */}
      <PipelineViz pending={pending} timings={result?.timings ?? null} />

      {error && (
        <div className="rounded-lg border border-crit/50 bg-crit/10 px-4 py-3 text-sm text-ink-100">
          <span className="font-semibold text-crit">✕ Error:</span> {error}
        </div>
      )}

      {/* ── Results ── */}
      {result && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
          <DraftViewer
            draft={result.draft}
            chunks={result.retrieval.chunks}
            onCiteClick={onCiteClick}
          />
          <div className="space-y-4">
            <TelemetryBar result={result} />
            <FlagList flags={result.draft.flags} />
            <RetrievalPanel
              chunks={result.retrieval.chunks}
              highlightSid={highlightSid}
            />
          </div>
        </div>
      )}
    </div>
  );
}
