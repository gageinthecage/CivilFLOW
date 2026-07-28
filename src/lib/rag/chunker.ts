import type { Chunk, CorpusDoc } from "../types";

const MAX_CHARS = 900;

/**
 * Paragraph-packing chunker with single-paragraph overlap.
 * Paragraphs are accumulated until ~MAX_CHARS; the last paragraph of a chunk
 * is repeated at the head of the next chunk so clause boundaries survive
 * retrieval (a citation should never land on a half-sentence).
 */
export function chunkDoc(doc: CorpusDoc): Chunk[] {
  const paragraphs = doc.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const groups: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const p of paragraphs) {
    if (currentLen + p.length > MAX_CHARS && current.length > 0) {
      groups.push(current);
      const overlap = current[current.length - 1];
      current = overlap.length < MAX_CHARS / 2 ? [overlap] : [];
      currentLen = current.reduce((n, s) => n + s.length, 0);
    }
    current.push(p);
    currentLen += p.length;
  }
  if (current.length > 0) groups.push(current);

  return groups.map((group, i) => {
    const text = group.join("\n\n");
    return {
      id: `${doc.id}#${i}`,
      docId: doc.id,
      docTitle: doc.title,
      category: doc.category,
      docTypes: doc.docTypes,
      division: doc.division,
      tags: doc.tags,
      source: doc.source,
      text,
      tokens: Math.ceil(text.length / 4),
    };
  });
}
