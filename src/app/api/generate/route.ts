import { NextResponse } from "next/server";
import { generateDocument } from "@/lib/llm/generate";
import { isDocTypeId } from "@/lib/docTypes";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      docType?: string;
      input?: Record<string, string>;
    };
    if (!body.docType || !isDocTypeId(body.docType)) {
      return NextResponse.json({ error: "Invalid docType" }, { status: 400 });
    }
    const result = await generateDocument(body.docType, body.input ?? {});
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed" },
      { status: 500 }
    );
  }
}
