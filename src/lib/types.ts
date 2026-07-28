// ── CivilFLOW shared domain types ────────────────────────────────────────────
// These types are the contract between the corpus, the RAG pipeline, the
// generation layer (live Claude + deterministic demo engine), and the UI.

export type DocTypeId = "po" | "subcontract" | "rfi";

export type CorpusCategory = "spec" | "clause" | "cost-code" | "exemplar" | "project";

/** One document in the knowledge base (src/data/corpus/*.json). */
export interface CorpusDoc {
  /** Stable slug, e.g. "spec-033000" or "clause-sub-indemnification". */
  id: string;
  title: string;
  category: CorpusCategory;
  /** Which drafting workflows this document is relevant to. */
  docTypes: DocTypeId[];
  /** CSI MasterFormat division, e.g. "03", when applicable. */
  division?: string;
  tags: string[];
  /** Full text. Plain prose / light markdown. Chunked at index time. */
  body: string;
  /** Human-readable provenance, e.g. "Master Subcontract Agreement v4.2". */
  source: string;
}

/** A chunk produced from a CorpusDoc at index-build time. */
export interface Chunk {
  /** `${docId}#${n}` */
  id: string;
  docId: string;
  docTitle: string;
  category: CorpusCategory;
  docTypes: DocTypeId[];
  division?: string;
  tags: string[];
  source: string;
  text: string;
  /** Approximate token count (chars / 4). */
  tokens: number;
}

/** A chunk scored by the hybrid retriever. */
export interface ScoredChunk extends Chunk {
  bm25Score: number;
  vectorScore: number;
  /** Reciprocal-rank-fusion score with metadata boost applied. */
  fusedScore: number;
  rank: number;
}

/** A retrieved chunk with its citation handle (S1, S2, …) assigned. */
export interface RetrievedChunk extends ScoredChunk {
  sid: string;
}

// ── Document generation ──────────────────────────────────────────────────────

export type FlagSeverity = "info" | "warning" | "critical";

export interface ReviewFlag {
  severity: FlagSeverity;
  /** What part of the draft the flag concerns, e.g. "Insurance Requirements". */
  field: string;
  note: string;
}

export interface DraftSection {
  heading: string;
  /** Markdown-ish body. May reference sources via citation handles. */
  body: string;
  /** Citation handles ("S1", "S3") into the retrieval set grounding this section. */
  citations: string[];
}

export interface DraftKV {
  label: string;
  value: string;
}

/** The structured document produced by generation (live or demo). */
export interface DraftDocument {
  docType: DocTypeId;
  /** Document number, e.g. "PO-2026-0147". Assigned server-side. */
  number: string;
  title: string;
  date: string;
  /** Header metadata table (project, vendor, ship-to, …). */
  fields: DraftKV[];
  sections: DraftSection[];
  /** Items a human reviewer must confirm before issuing the document. */
  flags: ReviewFlag[];
}

// ── Doc-type configuration (the config-driven document engine) ───────────────

export interface FieldDef {
  key: string;
  label: string;
  kind: "text" | "textarea" | "select";
  placeholder?: string;
  options?: string[];
  required?: boolean;
  /** Render at half width in the form grid. */
  half?: boolean;
}

export interface DocTypeConfig {
  id: DocTypeId;
  /** "Purchase Order" */
  name: string;
  /** "PO" */
  shortName: string;
  tagline: string;
  description: string;
  /** Document number prefix, e.g. "PO-2026-". */
  numberPrefix: string;
  /** Input form definition. */
  fields: FieldDef[];
  /** One or more complete sample inputs for the "Load sample" button. */
  samples: { label: string; values: Record<string, string> }[];
  /** Terms appended to the retrieval query to steer the hybrid search. */
  retrievalHints: string[];
  /** Doc-type-specific system prompt. Shared grounding rules are appended. */
  systemPrompt: string;
  /**
   * Deterministic composer used in Demo Mode (no API key) and by the eval
   * harness. Must produce a fully-grounded draft from the retrieved chunks.
   */
  demoCompose: (
    input: Record<string, string>,
    chunks: RetrievedChunk[],
    ctx: { number: string; date: string }
  ) => DraftDocument;
}

// ── API result shapes ────────────────────────────────────────────────────────

export interface StageTiming {
  stage: string;
  ms: number;
  detail?: string;
}

export interface GuardrailReport {
  /** Suspicious patterns found in user input (prompt-injection heuristics). */
  inputFlags: string[];
  /** Fraction of sections carrying at least one valid citation. */
  citationCoverage: number;
  /** Citation handles referenced by the draft that don't exist in the retrieval set. */
  invalidCitations: string[];
  schemaValid: boolean;
}

export interface UsageReport {
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export interface GenerateResult {
  mode: "live" | "demo";
  model: string | null;
  draft: DraftDocument;
  retrieval: {
    query: string;
    chunks: RetrievedChunk[];
  };
  guardrails: GuardrailReport;
  /** null in Demo Mode (no API spend). */
  usage: UsageReport | null;
  timings: StageTiming[];
}

// ── Evals ────────────────────────────────────────────────────────────────────

export interface EvalCase {
  id: string;
  name: string;
  docType: DocTypeId;
  /** Natural-language retrieval probe, phrased like a real field query. */
  query: string;
  /** Doc IDs that a correct retriever should surface in the top K. */
  expectDocIds: string[];
  /** Complete form input for the generation half of the check. */
  input: Record<string, string>;
  /** Minimum acceptable citation coverage for the generated draft. */
  minCitationCoverage: number;
}

export interface EvalCaseResult {
  caseId: string;
  name: string;
  docType: DocTypeId;
  retrievalHit: boolean;
  /** Reciprocal rank of the first expected doc (0 if not found in top K). */
  reciprocalRank: number;
  hitDocIds: string[];
  missedDocIds: string[];
  citationCoverage: number;
  schemaValid: boolean;
  passed: boolean;
}

export interface EvalSummary {
  totalCases: number;
  passed: number;
  hitRateAtK: number;
  mrr: number;
  avgCitationCoverage: number;
  schemaPassRate: number;
  k: number;
  results: EvalCaseResult[];
  /** Present only when Live Mode LLM-as-judge ran. */
  judge?: { model: string; avgScore: number; notes: string } | null;
}
