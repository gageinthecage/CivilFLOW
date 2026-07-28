import { getIndex } from "./index";
import { tokenize } from "./tokenize";
import { cosine } from "./embed";
import type { DocTypeId, RetrievedChunk, ScoredChunk } from "../types";

const RRF_K = 60;

/**
 * Hybrid retrieval: BM25 (lexical) and embedding cosine (semantic) rankings
 * are combined with Reciprocal Rank Fusion, then lightly re-ranked with a
 * metadata boost for chunks tagged as relevant to the active document type.
 */
export function retrieve(
  query: string,
  opts: { docType?: DocTypeId; k?: number } = {}
): ScoredChunk[] {
  const { docType, k = 6 } = opts;
  const index = getIndex();
  if (index.chunks.length === 0) return [];

  const queryTokens = tokenize(query);
  const queryVec = index.provider.embed(query);

  const bm25Scores = index.chunks.map((_, i) => index.bm25.score(queryTokens, i));
  const vecScores = index.vectors.map((v) => cosine(queryVec, v));

  const rankOf = (scores: number[]) => {
    const order = scores
      .map((score, idx) => ({ score, idx }))
      .sort((a, b) => b.score - a.score);
    const ranks = new Array<number>(scores.length);
    order.forEach((entry, rank) => {
      ranks[entry.idx] = rank + 1;
    });
    return ranks;
  };

  const bm25Ranks = rankOf(bm25Scores);
  const vecRanks = rankOf(vecScores);

  const scored: ScoredChunk[] = index.chunks.map((chunk, i) => {
    let fused = 1 / (RRF_K + bm25Ranks[i]) + 1 / (RRF_K + vecRanks[i]);
    // Metadata re-rank: prefer chunks curated for the active workflow.
    if (docType && chunk.docTypes.includes(docType)) fused *= 1.2;
    return {
      ...chunk,
      bm25Score: bm25Scores[i],
      vectorScore: vecScores[i],
      fusedScore: fused,
      rank: 0,
    };
  });

  scored.sort((a, b) => b.fusedScore - a.fusedScore);

  // Diversity cap: at most 2 chunks per source document in the top K, so a
  // single long document can't monopolize the model's context window.
  const MAX_PER_DOC = 2;
  const perDoc = new Map<string, number>();
  const top: ScoredChunk[] = [];
  for (const chunk of scored) {
    const seen = perDoc.get(chunk.docId) ?? 0;
    if (seen >= MAX_PER_DOC) continue;
    perDoc.set(chunk.docId, seen + 1);
    top.push(chunk);
    if (top.length >= k) break;
  }
  top.forEach((c, i) => (c.rank = i + 1));
  return top;
}

/** Assign citation handles (S1, S2, …) to a retrieval set. */
export function withSids(chunks: ScoredChunk[]): RetrievedChunk[] {
  return chunks.map((c, i) => ({ ...c, sid: `S${i + 1}` }));
}
