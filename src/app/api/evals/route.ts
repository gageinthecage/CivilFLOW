import { NextResponse } from "next/server";
import { runEvals } from "@/lib/evals/runner";

export const runtime = "nodejs";

export async function POST() {
  try {
    const summary = await runEvals();
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Eval run failed" },
      { status: 500 }
    );
  }
}
