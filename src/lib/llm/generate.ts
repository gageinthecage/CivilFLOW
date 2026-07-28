import { retrieve, withSids } from "../rag/retriever";
import { getDocType } from "../docTypes";
import { computeUsage, makeTimer } from "../telemetry";
import { scanInput, sanitizeInput, validateDraft } from "./guardrails";
import { buildRetrievalQuery, buildSystemPrompt, buildUserPrompt } from "./prompts";
import { generateStructured, isLiveMode, MODEL } from "./client";
import type { DocTypeId, DraftDocument, GenerateResult } from "../types";

let docCounter = 100 + Math.floor(Math.random() * 40);

/**
 * The end-to-end drafting pipeline:
 *   guardrails → hybrid retrieval → prompt assembly → generation → validation
 *
 * Generation runs against Claude with structured outputs when an API key is
 * configured (Live Mode); otherwise the doc type's deterministic composer
 * produces the draft from the same retrieval set (Demo Mode). A Live Mode
 * failure degrades to the deterministic engine instead of erroring out.
 */
export async function generateDocument(
  docTypeId: DocTypeId,
  rawInput: Record<string, string>
): Promise<GenerateResult> {
  const config = getDocType(docTypeId);
  const timer = makeTimer();

  // 1. Guardrails — scan untrusted field input before it reaches the prompt.
  const input = sanitizeInput(rawInput);
  const inputFlags = await timer.run("Guardrails", () => scanInput(input));

  // 2. Hybrid retrieval — BM25 + vector, fused with RRF.
  const query = buildRetrievalQuery(config, input);
  const chunks = await timer.run(
    "Retrieve",
    () => withSids(retrieve(query, { docType: docTypeId, k: 6 })),
    "BM25 + vector, RRF fusion, k=6"
  );

  const number = `${config.numberPrefix}${String(docCounter++).padStart(4, "0")}`;
  const date = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // 3–4. Prompt assembly + generation.
  let mode: "live" | "demo" = isLiveMode() ? "live" : "demo";
  let usage: GenerateResult["usage"] = null;
  let rawDraft: unknown;

  if (mode === "live") {
    try {
      const system = buildSystemPrompt(config);
      const user = await timer.run("Assemble prompt", () =>
        buildUserPrompt(config, input, chunks)
      );
      const generation = await timer.run(
        "Generate (Claude)",
        () => generateStructured(system, user),
        MODEL
      );
      rawDraft = generation.parsed;
      usage = computeUsage(MODEL, generation.inputTokens, generation.outputTokens);
    } catch (err) {
      // Degrade gracefully: keep the request alive on the deterministic engine.
      mode = "demo";
      inputFlags.push(
        `live generation failed (${err instanceof Error ? err.message : "unknown error"}) — served by deterministic engine`
      );
    }
  }

  if (rawDraft === undefined) {
    rawDraft = await timer.run(
      "Generate (deterministic)",
      () => config.demoCompose(input, chunks, { number, date }),
      "template + clause composition engine"
    );
  }

  // 5. Validation — structural check + citation grounding audit.
  const validSids = new Set(chunks.map((c) => c.sid));
  const { report, draft } = await timer.run("Validate", () =>
    validateDraft(rawDraft, validSids)
  );

  let finalDraft: DraftDocument;
  let finalReport = report;
  if (draft) {
    finalDraft = { ...draft, docType: docTypeId, number, date };
  } else {
    // Structural failure (should not happen with structured outputs) —
    // fall back to the deterministic composer so the user always gets a draft,
    // and re-run the grounding audit against it.
    mode = "demo";
    const fallback = config.demoCompose(input, chunks, { number, date });
    const revalidated = validateDraft(fallback, validSids);
    finalDraft = { ...(revalidated.draft ?? fallback), docType: docTypeId, number, date };
    finalReport = { ...revalidated.report, schemaValid: false };
  }

  return {
    mode,
    model: mode === "live" ? MODEL : null,
    draft: finalDraft,
    retrieval: { query, chunks },
    guardrails: { inputFlags, ...finalReport },
    usage: mode === "live" ? usage : null,
    timings: timer.timings,
  };
}
