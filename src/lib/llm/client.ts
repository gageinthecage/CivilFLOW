import Anthropic from "@anthropic-ai/sdk";
import { DRAFT_OUTPUT_SCHEMA } from "./schema";

export const MODEL = process.env.CIVILFLOW_MODEL || "claude-opus-5";

/** Live Mode = a real Claude call. Demo Mode = the deterministic engine. */
export function isLiveMode(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

export interface LiveGeneration {
  parsed: unknown;
  inputTokens: number;
  outputTokens: number;
}

/**
 * One structured-output generation call. The JSON schema constrains the
 * response shape server-side, so the text block is guaranteed-parseable JSON.
 */
export async function generateStructured(
  system: string,
  user: string
): Promise<LiveGeneration> {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: 16000,
    system,
    messages: [{ role: "user", content: user }],
    output_config: {
      format: { type: "json_schema", schema: DRAFT_OUTPUT_SCHEMA },
    },
  });

  if (response.stop_reason === "refusal") {
    throw new Error("Model declined the request (stop_reason: refusal).");
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("Output truncated at max_tokens; response JSON is incomplete.");
  }

  const text = response.content.find((b) => b.type === "text")?.text;
  if (!text) throw new Error("No text block in model response.");

  return {
    parsed: JSON.parse(text),
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
}

/** Lightweight LLM-as-judge scoring call used by the eval harness (Live Mode only). */
export async function judgeDraft(
  docName: string,
  draftJson: string,
  sourcesJson: string
): Promise<{ score: number; notes: string }> {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: 2000,
    system:
      "You are a construction contracts QA reviewer. Score drafts strictly. Respond as JSON only.",
    messages: [
      {
        role: "user",
        content: `Score this generated ${docName} from 1-5 on grounding (claims supported by the provided sources), completeness, and professional tone. Return {"score": <1-5 overall>, "notes": "<one sentence>"}.

DRAFT:\n${draftJson}\n\nSOURCES:\n${sourcesJson}`,
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties: {
            score: { type: "integer", enum: [1, 2, 3, 4, 5] },
            notes: { type: "string" },
          },
          required: ["score", "notes"],
          additionalProperties: false,
        },
      },
    },
  });
  const text = response.content.find((b) => b.type === "text")?.text ?? "{}";
  const parsed = JSON.parse(text) as { score?: number; notes?: string };
  return { score: parsed.score ?? 0, notes: parsed.notes ?? "" };
}
