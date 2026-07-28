import { loadCorpus } from "../corpus";
import { chunkDoc } from "./chunker";
import { buildBm25, type Bm25Index } from "./bm25";
import { localHashingProvider, type EmbeddingProvider } from "./embed";
import type { Chunk, CorpusDoc } from "../types";

export interface RagIndex {
  docs: CorpusDoc[];
  chunks: Chunk[];
  bm25: Bm25Index;
  vectors: Float32Array[];
  provider: EmbeddingProvider;
  builtAt: string;
  buildMs: number;
}

// Cache on globalThis so the index survives Next.js dev-server HMR reloads
// and is built exactly once per process.
const globalCache = globalThis as unknown as { __civilflowIndex?: RagIndex };

export function getIndex(): RagIndex {
  if (globalCache.__civilflowIndex) return globalCache.__civilflowIndex;

  const start = performance.now();
  const docs = loadCorpus();
  const chunks = docs.flatMap(chunkDoc);
  const provider = localHashingProvider;
  const bm25 = buildBm25(chunks.map((c) => c.text));
  const vectors = chunks.map((c) => provider.embed(c.text));

  const index: RagIndex = {
    docs,
    chunks,
    bm25,
    vectors,
    provider,
    builtAt: new Date().toISOString(),
    buildMs: Math.round(performance.now() - start),
  };
  globalCache.__civilflowIndex = index;
  return index;
}
