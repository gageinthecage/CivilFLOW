import { tokenize } from "./tokenize";

/**
 * Pluggable embedding provider interface.
 *
 * CivilFLOW ships with a deterministic local provider (feature-hashed
 * unigrams + bigrams, L2-normalized) so the vector half of the hybrid
 * retriever runs with zero external services and fully reproducible evals.
 * In production you would drop in a hosted provider (e.g. Voyage AI) behind
 * this same interface — nothing downstream changes.
 */
export interface EmbeddingProvider {
  name: string;
  dim: number;
  embed(text: string): Float32Array;
}

const DIM = 256;

// FNV-1a — fast, deterministic string hash for the feature hasher.
function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const localHashingProvider: EmbeddingProvider = {
  name: "local-hashing-256",
  dim: DIM,
  embed(text: string): Float32Array {
    const vec = new Float32Array(DIM);
    const tokens = tokenize(text);
    const features: string[] = [...tokens];
    for (let i = 0; i < tokens.length - 1; i++) {
      features.push(tokens[i] + "_" + tokens[i + 1]);
    }
    for (const f of features) {
      const h = fnv1a(f);
      const idx = h % DIM;
      const sign = (h >>> 8) % 2 === 0 ? 1 : -1;
      vec[idx] += sign;
    }
    // L2 normalize so dot product == cosine similarity
    let norm = 0;
    for (let i = 0; i < DIM; i++) norm += vec[i] * vec[i];
    norm = Math.sqrt(norm) || 1;
    for (let i = 0; i < DIM; i++) vec[i] /= norm;
    return vec;
  },
};

export function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}
