import type { DraftDocument, GuardrailReport } from "../types";

// Prompt-injection heuristics. Field notes and scope descriptions are
// untrusted input that gets embedded in the generation prompt — scan them
// before they go anywhere near the model.
const INJECTION_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i, label: "instruction-override attempt" },
  { pattern: /disregard\s+(the\s+)?(system|previous)/i, label: "instruction-override attempt" },
  { pattern: /you\s+are\s+now\s+/i, label: "role-reassignment attempt" },
  { pattern: /system\s*prompt/i, label: "system-prompt probing" },
  { pattern: /<\s*\/?\s*source/i, label: "context-delimiter spoofing" },
  { pattern: /\bBEGIN\s+(NEW\s+)?INSTRUCTIONS\b/i, label: "injected instruction block" },
];

export function scanInput(input: Record<string, string>): string[] {
  const flags: string[] = [];
  for (const [key, value] of Object.entries(input)) {
    if (typeof value !== "string") continue;
    for (const { pattern, label } of INJECTION_PATTERNS) {
      if (pattern.test(value)) flags.push(`${label} in "${key}"`);
    }
    if (value.length > 4000) flags.push(`oversized input in "${key}" (truncated)`);
  }
  return [...new Set(flags)];
}

/** Clamp field values so a single field can't blow out the prompt budget. */
export function sanitizeInput(input: Record<string, string>): Record<string, string> {
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(input)) {
    clean[key] = String(value ?? "").slice(0, 4000);
  }
  return clean;
}

/**
 * Structural validation of a draft (works for both live JSON output and the
 * demo engine) plus citation grounding checks against the retrieval set.
 */
export function validateDraft(
  draft: unknown,
  validSids: Set<string>
): { report: Omit<GuardrailReport, "inputFlags">; draft: DraftDocument | null } {
  const fail = (partial?: Partial<GuardrailReport>) => ({
    report: {
      citationCoverage: 0,
      invalidCitations: [],
      schemaValid: false,
      ...partial,
    },
    draft: null,
  });

  if (typeof draft !== "object" || draft === null) return fail();
  const d = draft as DraftDocument;
  if (typeof d.title !== "string" || !Array.isArray(d.sections) || !Array.isArray(d.fields)) {
    return fail();
  }

  const invalidCitations: string[] = [];
  let cited = 0;
  const sections = d.sections.filter(
    (s) => s && typeof s.heading === "string" && typeof s.body === "string"
  );
  for (const section of sections) {
    const cites = Array.isArray(section.citations) ? section.citations : [];
    section.citations = cites.filter((c) => {
      const ok = validSids.has(c);
      if (!ok) invalidCitations.push(c);
      return ok;
    });
    if (section.citations.length > 0) cited++;
  }

  const flags = Array.isArray(d.flags)
    ? d.flags.filter((f) => f && typeof f.note === "string")
    : [];

  return {
    report: {
      citationCoverage: sections.length > 0 ? cited / sections.length : 0,
      invalidCitations: [...new Set(invalidCitations)],
      schemaValid: true,
    },
    draft: { ...d, sections, flags },
  };
}
