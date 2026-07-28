"use client";

import type { DraftDocument, RetrievedChunk } from "@/lib/types";
import { draftToMarkdown } from "@/lib/markdown";

/**
 * The generated document, rendered as paper. Citation chips resolve against
 * the retrieval set — click one to open that source in the evidence panel.
 */
export default function DraftViewer({
  draft,
  chunks,
  onCiteClick,
}: {
  draft: DraftDocument;
  chunks: RetrievedChunk[];
  onCiteClick?: (sid: string) => void;
}) {
  const bySid = new Map(chunks.map((c) => [c.sid, c]));

  const download = () => {
    const blob = new Blob([draftToMarkdown(draft)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${draft.number}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          Generated draft
        </div>
        <div className="flex gap-2">
          <button
            onClick={download}
            className="rounded border border-ink-600 bg-ink-800 px-3 py-1.5 text-xs font-medium text-ink-200 transition-colors hover:border-ink-500 hover:text-ink-100"
          >
            ↓ Export .md
          </button>
          <button
            onClick={() => window.print()}
            className="rounded border border-ink-600 bg-ink-800 px-3 py-1.5 text-xs font-medium text-ink-200 transition-colors hover:border-ink-500 hover:text-ink-100"
          >
            ⎙ Print / PDF
          </button>
        </div>
      </div>

      <article className="print-area rounded-lg border border-paper-edge bg-paper px-8 py-8 text-paper-ink shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        <header className="border-b-2 border-paper-ink pb-4">
          <div className="flex items-start justify-between gap-4">
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide">
              {draft.title}
            </h1>
            <div className="text-right">
              <div className="font-mono text-sm font-semibold">{draft.number}</div>
              <div className="font-mono text-xs text-paper-muted">{draft.date}</div>
            </div>
          </div>
        </header>

        <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-1.5 border-b border-paper-edge pb-4 sm:grid-cols-2">
          {draft.fields.map((f, i) => (
            <div key={i} className="flex gap-2 text-[13px]">
              <dt className="min-w-36 shrink-0 font-semibold">{f.label}:</dt>
              <dd
                className={
                  f.value.includes("[TO BE CONFIRMED]")
                    ? "font-medium text-amber-700"
                    : "text-paper-ink"
                }
              >
                {f.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 space-y-5">
          {draft.sections.map((section, i) => (
            <section key={i}>
              <h2 className="font-display text-sm font-bold uppercase tracking-wider">
                {i + 1}. {section.heading}
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed whitespace-pre-wrap">
                {section.body}
              </p>
              {section.citations.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-paper-muted">
                    Grounded in
                  </span>
                  {section.citations.map((sid) => {
                    const source = bySid.get(sid);
                    return (
                      <button
                        key={sid}
                        onClick={() => onCiteClick?.(sid)}
                        title={source ? `${source.docTitle} — ${source.source}` : sid}
                        className="rounded border border-accent-deep/50 bg-accent/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent-deep transition-colors hover:bg-accent/20"
                      >
                        {sid}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>

        <footer className="mt-8 border-t border-paper-edge pt-3 font-mono text-[10px] text-paper-muted">
          Drafted by CivilFLOW · retrieval-grounded generation · review required before issuance
        </footer>
      </article>
    </div>
  );
}
