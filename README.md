# CivilFLOW

**Construction paperwork drafted from your own standards — with citations, review flags, and evals built in.**

`Next.js 16` · `TypeScript` · `Claude API (structured outputs)` · `Hybrid RAG` · `Zero-setup demo mode`

CivilFLOW is a retrieval-augmented document engine for construction operations. It drafts Purchase Orders, Subcontracts, and RFIs from a company's own clause library and specification corpus, cites every grounded section back to its source, and flags anything it had to assume for human review before the document goes out the door.

---

## The problem

If you've worked in a GC's office, you know where the hours go. A project engineer drafting a subcontract spends an afternoon copying insurance requirements out of the last one, hunting down the current flow-down language, and hoping the master agreement version they pulled clauses from is still the one legal blessed. An RFI written in a hurry from the field gets bounced because it asks three questions at once and doesn't reference the governing spec section. A PO goes out with last year's additional-insured endorsement language.

These aren't typos. A wrong insurance limit or a missing flow-down clause is a real liability that surfaces months later, usually attached to a claim. And the people producing this paperwork — PMs and PEs — are the most schedule-constrained people on the job.

The failure mode of naive "AI drafting" here is worse than the manual process: a model that confidently invents a spec section number or an indemnification standard is a lawsuit generator. CivilFLOW is built around the opposite premise: **the model may only assert what the company's own retrieved documents support, must cite what it used, and must surface everything else as a human-review flag.**

## What it does

- **Three drafting studios** — Purchase Order, Subcontract, and RFI, each a config-driven workflow (`src/lib/docTypes/`) with its own input form, retrieval hints, system prompt, and deterministic composer. Adding a fourth document type means writing one config file and registering it in the doc-type registry.
- **Grounded citations** — retrieved corpus chunks enter the prompt as `<source id="S1">` blocks; every draft section carries a `citations` array of the handles that ground it, rendered in the UI next to the text they support.
- **Review flags (human-in-the-loop)** — the draft schema requires a `flags` array: assumptions made, missing inputs, unusual terms, each with `info`/`warning`/`critical` severity. The engine's contract is to surface uncertainty, not paper over it.
- **Knowledge explorer** — browse every indexed document and fire live queries at the hybrid retriever, with BM25, cosine, and RRF-fused scores shown side by side (`/knowledge`).
- **Eval harness** — a golden set of retrieval + generation cases scored on hit@5, MRR, citation coverage, and schema validity, with an optional LLM-as-judge pass in Live Mode (`/evals`).

## Architecture

```mermaid
flowchart LR
    A[Field input] --> B["Guardrails<br/>injection scan + sanitation"]
    B --> C1
    B --> C2
    subgraph HR [Hybrid retrieval]
        C1[BM25] --> C3[RRF fusion]
        C2["Hashed embeddings<br/>cosine"] --> C3
        C3 --> C4["Metadata rerank<br/>by doc type"]
    end
    C4 --> D["Prompt assembly<br/>source blocks S1…Sk"]
    D --> E{Mode}
    E -->|Live| F["Claude<br/>structured outputs"]
    E -->|Demo / fallback| G["Deterministic<br/>composition engine"]
    F --> H["Validation<br/>schema + citation audit"]
    G --> H
    H --> I[Draft + flags + telemetry]
```

Every request through `generateDocument` (`src/lib/llm/generate.ts`) passes up to five instrumented stages — prompt assembly runs only in Live Mode; the deterministic composer builds directly from the retrieval set, so Demo Mode telemetry shows four:

1. **Guardrails** (`src/lib/llm/guardrails.ts`) — field values are clamped to a length budget and scanned against prompt-injection heuristics (instruction overrides, role reassignment, context-delimiter spoofing) before anything reaches the prompt. Findings are reported, not silently dropped.
2. **Hybrid retrieval** (`src/lib/rag/retriever.ts`) — the query (user input + doc-type steering terms) is scored against every chunk by Okapi BM25 (`src/lib/rag/bm25.ts`) and by cosine over feature-hashed embeddings (`src/lib/rag/embed.ts`). The two rankings are combined with Reciprocal Rank Fusion, then lightly re-ranked with a metadata boost for chunks curated for the active document type. The index (`src/lib/rag/index.ts`) is built once per process from `src/data/corpus/*.json` via a paragraph-packing chunker with clause-boundary overlap (`src/lib/rag/chunker.ts`).
3. **Prompt assembly** (`src/lib/llm/prompts.ts`) — top-k chunks become `<source id="S1">` blocks; shared grounding rules are appended to the doc-type system prompt. The rules explicitly mark source content and field values as data, not instructions.
4. **Generation** — in Live Mode, one Claude call with a JSON-schema-constrained output (`src/lib/llm/client.ts`, `src/lib/llm/schema.ts`). Without an API key — or if the live call fails — the doc type's deterministic composer (`demoCompose` in `src/lib/docTypes/*.ts`) produces a fully grounded draft from the same retrieval set.
5. **Validation** (`src/lib/llm/guardrails.ts`) — structural check plus a citation grounding audit: any citation handle not present in the actual retrieval set is stripped and reported, and per-section citation coverage is computed. Stage timings and token cost land in the response via `src/lib/telemetry.ts`.

## AI engineering decisions

The choices below are the point of the project.

- **Hybrid retrieval, not vector-only.** Construction queries are full of exact-match tokens that embeddings mangle — spec sections ("03 30 00"), drawing numbers ("S-201"), CSI divisions. BM25 nails those; embeddings catch the paraphrases ("footing rebar" vs. "concrete reinforcement"). Each ranker covers the other's blind spot.
- **RRF instead of score blending.** BM25 scores and cosine similarities live on incomparable scales; any weighted sum of raw scores is a tuning trap. Reciprocal Rank Fusion combines *ranks*, which is scale-free, hyperparameter-light (one constant, k=60), and hard to break.
- **Pluggable `EmbeddingProvider` interface.** The shipped provider is a deterministic local feature hasher (FNV-1a over unigrams + bigrams, 256-d, L2-normalized) — zero external services, byte-for-byte reproducible evals, instant cold start. In production you'd drop a hosted embedding API behind the same interface and nothing downstream changes. The interface is the design; the hasher is an honest placeholder.
- **Structured outputs, not freeform parsing.** The draft shape is enforced server-side with a JSON schema (`output_config.format: json_schema`), so there is no regex-parsing of markdown, no "the model forgot a section" failure class, and the `flags` array — the human-review contract — is *required*, not hoped for.
- **Citation audit that strips hallucinations.** Even schema-valid output can cite a source handle that doesn't exist. The validator checks every citation against the actual retrieval set, removes invalid ones, reports them in the guardrail panel, and computes citation coverage per draft. Trust is measured, not assumed.
- **Prompt-injection guardrails on field input.** Free-text fields (scope descriptions, RFI questions) are untrusted input embedded in a prompt. They're length-clamped and scanned for override patterns before generation, and the grounding rules instruct the model to treat embedded instructions as data and flag them.
- **Graceful live → demo degradation.** A failed Claude call (refusal, truncation, network) never 500s — the request is served by the deterministic engine with an explanatory flag. The user always gets a draft; the failure is visible, not fatal.
- **Deterministic demo mode doubles as an eval fixture.** Each doc type's composer produces grounded drafts from real retrieval sets with zero API spend, which makes the eval suite free, fast, and perfectly reproducible — and makes the whole app runnable by a reviewer with no API key in under a minute.
- **Per-stage cost and latency telemetry.** Every pipeline stage is wall-clock timed and every live call is priced from a per-model token table, surfaced in the UI per request. You cannot optimize a pipeline you haven't instrumented.

## Evals

The harness (`src/lib/evals/runner.ts`) runs a golden set (`src/lib/evals/golden.ts`) of realistic field queries and complete form inputs, split into two halves per case:

| Metric | What it measures here |
| --- | --- |
| **hit@5** | Did the hybrid retriever surface at least one expected corpus doc in the top 5 for the case's query? The floor for everything downstream. |
| **MRR** | *Where* the first expected doc landed. Position matters — chunk rank determines prompt position and citation handle. |
| **Citation coverage** | Fraction of draft sections carrying at least one valid citation. Low coverage means the draft is asserting things its sources don't support. |
| **Schema validity** | Did the draft pass structural validation? Should be ~100% with structured outputs; the deterministic path keeps it honest. |

The generation half deliberately runs the deterministic engine, so the suite costs nothing and produces identical numbers on every run — a regression in retrieval or composition shows up as a metric change, not a vibe. In Live Mode, an LLM-as-judge pass scores a sample of drafts on grounding, completeness, and tone on top of the mechanical metrics.

A golden set matters because retrieval quality degrades silently: re-chunk the corpus, tweak the tokenizer, or adjust the metadata boost, and nothing crashes — the right clause just quietly stops showing up. The golden set turns that silence into a red number.

## Getting started

```bash
git clone <repo-url> && cd civilflow
npm install
npm run dev
```

Open http://localhost:3000. That's it — with no API key, CivilFLOW runs in **Demo Mode** on the deterministic engine, with the full retrieval pipeline, citations, flags, and evals working end to end.

For **Live Mode** (Claude-generated drafts + LLM-as-judge evals), add a key to `.env`:

```bash
ANTHROPIC_API_KEY=sk-ant-...
# optional — defaults to claude-opus-5
CIVILFLOW_MODEL=claude-opus-5
```

## Project structure

```
src/
├── app/
│   ├── page.tsx               # Dashboard: pipeline, corpus stats, studios
│   ├── draft/[docType]/       # The three drafting studios
│   ├── knowledge/             # Corpus browser + retrieval playground
│   ├── evals/                 # Eval harness UI
│   └── api/                   # generate · retrieve · corpus · evals
├── lib/
│   ├── rag/                   # chunker · tokenize · bm25 · embed · retriever · index
│   ├── llm/                   # guardrails · prompts · schema · client · generate
│   ├── docTypes/              # po · subcontract · rfi configs + demoKit composers
│   ├── evals/                 # golden set + runner
│   ├── corpus.ts              # knowledge-base loader
│   ├── markdown.ts            # draft → .md export
│   ├── telemetry.ts           # stage timing + cost accounting
│   └── types.ts               # the shared domain contract
├── components/                # DraftViewer, RetrievalPanel, PipelineViz, …
└── data/corpus/               # knowledge base (CorpusDoc JSON)
```

## Roadmap

- **DOCX export** — issue-ready documents, not just on-screen drafts
- **Hosted embedding provider** — a real embedding API behind the existing `EmbeddingProvider` interface
- **Per-project corpus namespaces** — project-specific specs and exemplars scoped per job
- **Retrieval caching** — memoize query → retrieval sets across a drafting session
- **Auth + audit trail** — who drafted, who reviewed, who issued

---

Built by **Gage Boyd** — CS/Math student with a construction-industry background, building at the intersection of the two.

All demo data — company standards, projects, vendors, and "Meridian Builders Inc." itself — is fictional. Generated documents are drafts for human review, not legal advice.
