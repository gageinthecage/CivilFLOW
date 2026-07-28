"use client";

import { useEffect, useMemo, useState } from "react";
import RetrievalPanel from "@/components/RetrievalPanel";
import StatTile from "@/components/StatTile";
import type { RetrievedChunk, ScoredChunk } from "@/lib/types";

interface CorpusSummary {
  builtAt: string;
  buildMs: number;
  embeddingProvider: string;
  embeddingDim: number;
  totalDocs: number;
  totalChunks: number;
  docs: {
    id: string;
    title: string;
    category: string;
    docTypes: string[];
    division: string | null;
    tags: string[];
    source: string;
    chars: number;
    chunks: number;
  }[];
}

const CATEGORY_ORDER = ["spec", "clause", "cost-code", "exemplar", "project"];
const CATEGORY_LABEL: Record<string, string> = {
  spec: "Specification excerpts",
  clause: "Clause library",
  "cost-code": "Cost codes",
  exemplar: "Past documents (exemplars)",
  project: "Project profiles",
};

export default function KnowledgePage() {
  const [corpus, setCorpus] = useState<CorpusSummary | null>(null);
  const [filter, setFilter] = useState("");

  // Retrieval playground state
  const [query, setQuery] = useState("");
  const [docType, setDocType] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<{ ms: number; chunks: RetrievedChunk[] } | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/corpus")
      .then((r) => r.json())
      .then(setCorpus)
      .catch(() => setCorpus(null));
  }, []);

  const runSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch("/api/retrieve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, docType: docType || undefined, k: 8 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed");
      const chunks: RetrievedChunk[] = (data.chunks as ScoredChunk[]).map((c) => ({
        ...c,
        sid: `R${c.rank}`,
      }));
      setResults({ ms: data.ms, chunks });
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  };

  const filteredDocs = useMemo(() => {
    if (!corpus) return [];
    const f = filter.trim().toLowerCase();
    if (!f) return corpus.docs;
    return corpus.docs.filter(
      (d) =>
        d.title.toLowerCase().includes(f) ||
        d.tags.some((t) => t.toLowerCase().includes(f)) ||
        d.id.includes(f)
    );
  }, [corpus, filter]);

  return (
    <div className="px-6 py-8 lg:px-10">
      <header className="mb-6">
        <div className="font-mono text-[11px] uppercase tracking-widest text-steel">
          Knowledge base · what the drafts are grounded in
        </div>
        <h1 className="mt-1 font-display text-4xl font-bold tracking-wide">
          Corpus &amp; Retrieval Playground
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-300">
          Every draft is grounded in this corpus — company-standard clauses,
          specification excerpts, cost codes, and exemplar documents. Fire a query at
          the hybrid retriever to see exactly what the generation pipeline would see.
        </p>
      </header>

      {corpus && (
        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Documents" value={String(corpus.totalDocs)} />
          <StatTile label="Chunks" value={String(corpus.totalChunks)} sub="~900-char, paragraph-packed" />
          <StatTile label="Embeddings" value={`${corpus.embeddingDim}-d`} sub={corpus.embeddingProvider} />
          <StatTile label="Index build" value={`${corpus.buildMs} ms`} sub="in-memory, per process" />
        </section>
      )}

      {/* ── Playground ── */}
      <section className="rounded-lg border border-ink-700 bg-ink-800 p-5">
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          Retrieval playground · BM25 + vector · RRF fused
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runSearch()}
            placeholder='Try: "concrete footing rebar conflict" or "subcontractor insurance limits"'
            className="flex-1 rounded-md border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 focus:border-accent/60 focus:outline-none"
          />
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="rounded-md border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-100 focus:border-accent/60 focus:outline-none"
          >
            <option value="">All workflows</option>
            <option value="po">Boost: Purchase Order</option>
            <option value="subcontract">Boost: Subcontract</option>
            <option value="rfi">Boost: RFI</option>
          </select>
          <button
            onClick={runSearch}
            disabled={searching || !query.trim()}
            className="rounded-md bg-accent px-5 py-2 font-display text-sm font-semibold uppercase tracking-wider text-ink-950 transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            {searching ? "Searching…" : "Retrieve"}
          </button>
        </div>

        {searchError && (
          <div className="mt-3 text-sm text-crit">✕ {searchError}</div>
        )}
        {results && (
          <div className="mt-4">
            <div className="mb-2 font-mono text-[11px] text-ink-400">
              {results.chunks.length} chunks in {results.ms} ms
            </div>
            <RetrievalPanel chunks={results.chunks} />
          </div>
        )}
      </section>

      {/* ── Corpus browser ── */}
      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
            Corpus browser
          </div>
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by title, tag, id…"
            className="w-64 rounded-md border border-ink-600 bg-ink-900 px-3 py-1.5 text-xs text-ink-100 placeholder:text-ink-500 focus:border-accent/60 focus:outline-none"
          />
        </div>

        {!corpus ? (
          <div className="mt-4 text-sm text-ink-400">Loading corpus…</div>
        ) : (
          CATEGORY_ORDER.map((cat) => {
            const docs = filteredDocs.filter((d) => d.category === cat);
            if (docs.length === 0) return null;
            return (
              <div key={cat} className="mt-5">
                <h2 className="font-display text-lg font-semibold tracking-wide">
                  {CATEGORY_LABEL[cat] ?? cat}{" "}
                  <span className="font-mono text-xs font-normal text-ink-500">
                    ({docs.length})
                  </span>
                </h2>
                <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
                  {docs.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-md border border-ink-700 bg-ink-800 px-4 py-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-medium text-ink-100">{doc.title}</div>
                        <span className="shrink-0 font-mono text-[10px] text-ink-500">
                          {doc.chunks} chunk{doc.chunks === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-ink-500">
                        {doc.id}
                        {doc.division ? ` · Div ${doc.division}` : ""} · {doc.source}
                      </div>
                      {doc.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {doc.tags.slice(0, 6).map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-ink-700 px-1.5 py-0.5 font-mono text-[10px] text-ink-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
