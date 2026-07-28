import { NextResponse } from "next/server";
import { getIndex } from "@/lib/rag/index";

export const runtime = "nodejs";

export async function GET() {
  const index = getIndex();
  const chunkCounts = new Map<string, number>();
  for (const chunk of index.chunks) {
    chunkCounts.set(chunk.docId, (chunkCounts.get(chunk.docId) ?? 0) + 1);
  }
  return NextResponse.json({
    builtAt: index.builtAt,
    buildMs: index.buildMs,
    embeddingProvider: index.provider.name,
    embeddingDim: index.provider.dim,
    totalDocs: index.docs.length,
    totalChunks: index.chunks.length,
    docs: index.docs.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      docTypes: d.docTypes,
      division: d.division ?? null,
      tags: d.tags,
      source: d.source,
      chars: d.body.length,
      chunks: chunkCounts.get(d.id) ?? 0,
    })),
  });
}
