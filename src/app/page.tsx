import Link from "next/link";
import { getIndex } from "@/lib/rag/index";
import { DOC_TYPE_LIST } from "@/lib/docTypes";
import StatTile from "@/components/StatTile";

export const dynamic = "force-dynamic";

const PIPELINE_STAGES = [
  { name: "Guardrails", detail: "injection scan + input sanitation" },
  { name: "Hybrid Retrieval", detail: "BM25 + embeddings → RRF fusion" },
  { name: "Prompt Assembly", detail: "grounded context blocks S1…Sk" },
  { name: "Generation", detail: "Claude structured outputs / demo engine" },
  { name: "Validation", detail: "schema + citation grounding audit" },
];

export default function Dashboard() {
  const index = getIndex();
  const live = Boolean(process.env.ANTHROPIC_API_KEY);

  return (
    <div className="px-6 py-8 lg:px-10">
      {/* ── Hero ── */}
      <section className="blueprint-grid relative overflow-hidden rounded-xl border border-ink-700 bg-ink-850 px-8 py-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
        <div className="font-mono text-[11px] uppercase tracking-widest text-steel">
          Retrieval-augmented document engine · construction ops
        </div>
        <h1 className="mt-3 max-w-3xl font-display text-5xl font-bold leading-tight tracking-wide">
          Contract-grade paperwork,{" "}
          <span className="text-accent">drafted from your own standards.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-300">
          CivilFLOW turns hours of Purchase Order, Subcontract, and RFI drafting into
          minutes. A hybrid RAG pipeline retrieves the company&apos;s own clause library,
          spec sections, and past documents; an LLM composes the draft with structured
          outputs; every section carries citations back to the source — and anything
          the engine had to assume is flagged for human review.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/draft/rfi"
            className="rounded-md bg-accent px-5 py-2.5 font-display text-sm font-semibold uppercase tracking-wider text-ink-950 transition-colors hover:bg-accent-deep"
          >
            Draft a document →
          </Link>
          <span
            className={`rounded px-2.5 py-1.5 font-mono text-[11px] font-semibold ${
              live ? "bg-good/15 text-good" : "bg-steel/15 text-steel"
            }`}
          >
            {live ? "● LIVE MODE — Claude API connected" : "● DEMO MODE — deterministic engine, zero setup"}
          </span>
        </div>
      </section>

      {/* ── Pipeline strip ── */}
      <section className="mt-6 rounded-xl border border-ink-700 bg-ink-800 px-6 py-5">
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          The pipeline behind every draft
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-5">
          {PIPELINE_STAGES.map((stage, i) => (
            <div key={stage.name} className="relative rounded-lg border border-ink-700 bg-ink-850 px-4 py-3">
              <div className="font-mono text-[10px] text-accent">0{i + 1}</div>
              <div className="mt-1 font-display text-sm font-semibold tracking-wide">
                {stage.name}
              </div>
              <div className="mt-1 text-[11px] leading-snug text-ink-400">{stage.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Corpus stats ── */}
      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Knowledge docs" value={String(index.docs.length)} sub="specs · clauses · exemplars" />
        <StatTile label="Indexed chunks" value={String(index.chunks.length)} sub={`built in ${index.buildMs} ms`} />
        <StatTile label="Embedding space" value={`${index.provider.dim}-d`} sub={index.provider.name} />
        <StatTile label="Retrieval" value="Hybrid" sub="BM25 + vector · RRF fused" />
      </section>

      {/* ── Studios ── */}
      <section className="mt-6">
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          Drafting studios
        </div>
        <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {DOC_TYPE_LIST.map((dt) => (
            <Link
              key={dt.id}
              href={`/draft/${dt.id}`}
              className="group rounded-xl border border-ink-700 bg-ink-800 p-5 transition-colors hover:border-accent/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded border border-accent/50 px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                  {dt.shortName}
                </span>
                <span className="text-ink-500 transition-transform group-hover:translate-x-1 group-hover:text-accent">
                  →
                </span>
              </div>
              <div className="mt-3 font-display text-xl font-semibold tracking-wide">
                {dt.name}
              </div>
              <div className="mt-1 text-[13px] leading-relaxed text-ink-400">{dt.tagline}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Engineering panels ── */}
      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Link
          href="/knowledge"
          className="group rounded-xl border border-ink-700 bg-ink-800 p-5 transition-colors hover:border-steel/50"
        >
          <div className="font-mono text-[10px] uppercase tracking-widest text-steel">
            Knowledge base
          </div>
          <div className="mt-2 font-display text-lg font-semibold tracking-wide">
            Browse the corpus · retrieval playground
          </div>
          <div className="mt-1 text-[13px] text-ink-400">
            Inspect every indexed document and fire live queries at the hybrid
            retriever — BM25, cosine, and fused scores side by side.
          </div>
        </Link>
        <Link
          href="/evals"
          className="group rounded-xl border border-ink-700 bg-ink-800 p-5 transition-colors hover:border-steel/50"
        >
          <div className="font-mono text-[10px] uppercase tracking-widest text-steel">
            Eval harness
          </div>
          <div className="mt-2 font-display text-lg font-semibold tracking-wide">
            Golden-set retrieval + grounding evals
          </div>
          <div className="mt-1 text-[13px] text-ink-400">
            hit@5, MRR, citation coverage, and schema validity over a golden set —
            plus LLM-as-judge in Live Mode.
          </div>
        </Link>
      </section>
    </div>
  );
}
