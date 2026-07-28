import type {
  CorpusCategory,
  DraftKV,
  DraftSection,
  RetrievedChunk,
  ReviewFlag,
} from "../types";

// ── Helpers for deterministic (Demo Mode) document composers ─────────────────
// Composers receive the same retrieval set the live model would, so demo
// drafts are genuinely grounded: clause language comes out of the corpus,
// with citations, not from hardcoded strings.

/** Filter the retrieval set by category and/or tag overlap. */
export function pickChunks(
  chunks: RetrievedChunk[],
  opts: { category?: CorpusCategory; tags?: string[]; limit?: number } = {}
): RetrievedChunk[] {
  let picked = chunks;
  if (opts.category) picked = picked.filter((c) => c.category === opts.category);
  if (opts.tags && opts.tags.length > 0) {
    const wanted = new Set(opts.tags);
    const tagged = picked.filter((c) => c.tags.some((t) => wanted.has(t)));
    if (tagged.length > 0) picked = tagged;
  }
  return picked.slice(0, opts.limit ?? picked.length);
}

/** Trim a chunk to its first paragraphs without cutting mid-sentence. */
export function excerpt(text: string, maxChars = 550): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".\n"));
  return lastStop > maxChars * 0.5 ? cut.slice(0, lastStop + 1) : cut + "…";
}

/**
 * Build a section whose body is composed from corpus clause language,
 * citing each chunk it drew from. Falls back to `fallbackBody` (plus a
 * caller-visible signal via empty citations) when retrieval surfaced nothing.
 */
export function clauseSection(
  heading: string,
  chunks: RetrievedChunk[],
  opts: {
    intro?: string;
    tags?: string[];
    category?: CorpusCategory;
    limit?: number;
    fallbackBody?: string;
  } = {}
): DraftSection {
  const picked = pickChunks(chunks, {
    category: opts.category,
    tags: opts.tags,
    limit: opts.limit ?? 2,
  });
  if (picked.length === 0) {
    return {
      heading,
      body:
        opts.fallbackBody ??
        "[TO BE CONFIRMED — no company-standard language was retrieved for this section.]",
      citations: [],
    };
  }
  const body = [opts.intro, ...picked.map((c) => excerpt(c.text))]
    .filter(Boolean)
    .join("\n\n");
  return { heading, body, citations: picked.map((c) => c.sid) };
}

export function kv(label: string, value: string | undefined, fallback = "[TO BE CONFIRMED]"): DraftKV {
  const v = value?.trim();
  return { label, value: v && v.length > 0 ? v : fallback };
}

/** Emit a review flag for every required input the user left blank. */
export function missingInputFlags(
  input: Record<string, string>,
  required: { key: string; label: string }[]
): ReviewFlag[] {
  return required
    .filter(({ key }) => !input[key]?.trim())
    .map(({ label }) => ({
      severity: "warning" as const,
      field: label,
      note: `${label} was not provided — confirm before issuing.`,
    }));
}
