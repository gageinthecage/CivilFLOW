const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "have",
  "in", "is", "it", "its", "of", "on", "or", "shall", "such", "that", "the",
  "their", "this", "to", "was", "were", "will", "with", "any", "all", "may",
]);

/** Lowercase word tokenizer with stopword removal, shared by BM25 and embeddings. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}
