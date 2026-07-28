import { tokenize } from "./tokenize";

// Okapi BM25 — the lexical half of the hybrid retriever.
const K1 = 1.4;
const B = 0.75;

export interface Bm25Index {
  score(queryTokens: string[], docIdx: number): number;
  size: number;
}

export function buildBm25(texts: string[]): Bm25Index {
  const docTokens = texts.map(tokenize);
  const docLens = docTokens.map((t) => t.length);
  const avgLen =
    docLens.reduce((a, b) => a + b, 0) / Math.max(docLens.length, 1) || 1;

  // term -> document frequency, and per-doc term counts
  const df = new Map<string, number>();
  const tf: Map<string, number>[] = docTokens.map((tokens) => {
    const counts = new Map<string, number>();
    for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1);
    for (const t of counts.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    return counts;
  });

  const n = texts.length;
  const idf = (term: string) => {
    const d = df.get(term) ?? 0;
    return Math.log(1 + (n - d + 0.5) / (d + 0.5));
  };

  return {
    size: n,
    score(queryTokens, docIdx) {
      const counts = tf[docIdx];
      const len = docLens[docIdx];
      let score = 0;
      for (const term of queryTokens) {
        const f = counts.get(term);
        if (!f) continue;
        score +=
          (idf(term) * f * (K1 + 1)) /
          (f + K1 * (1 - B + (B * len) / avgLen));
      }
      return score;
    },
  };
}
