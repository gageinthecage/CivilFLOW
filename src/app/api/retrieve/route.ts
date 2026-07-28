import { NextResponse } from "next/server";
import { retrieve } from "@/lib/rag/retriever";
import { isDocTypeId } from "@/lib/docTypes";
import type { DocTypeId } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      query?: string;
      docType?: string;
      k?: number;
    };
    const query = body.query?.trim();
    if (!query) {
      return NextResponse.json({ error: "Query required" }, { status: 400 });
    }
    const docType: DocTypeId | undefined =
      body.docType && isDocTypeId(body.docType) ? body.docType : undefined;
    const k = Math.min(Math.max(body.k ?? 8, 1), 20);
    const started = performance.now();
    const chunks = retrieve(query, { docType, k });
    return NextResponse.json({
      query,
      ms: Math.round(performance.now() - started),
      chunks,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Retrieval failed" },
      { status: 500 }
    );
  }
}
