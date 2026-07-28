import { retrieve } from "../rag/retriever";
import { withSids } from "../rag/retriever";
import { getDocType } from "../docTypes";
import { validateDraft } from "../llm/guardrails";
import { isLiveMode, judgeDraft, MODEL } from "../llm/client";
import { GOLDEN_SET } from "./golden";
import type { EvalCaseResult, EvalSummary } from "../types";

const K = 5;

/**
 * Eval harness. Two halves per golden case:
 *
 *  1. Retrieval — does the hybrid retriever surface the expected corpus docs
 *     in the top K for a realistic field query? (hit@K + reciprocal rank)
 *  2. Generation — run the deterministic composer over a real retrieval set
 *     and audit the draft: schema validity + citation grounding coverage.
 *
 * The generation half runs the deterministic engine on purpose: it makes the
 * suite reproducible and free. In Live Mode an LLM-as-judge pass over a
 * sample of drafts is added on top.
 */
export async function runEvals(): Promise<EvalSummary> {
  const results: EvalCaseResult[] = [];

  for (const testCase of GOLDEN_SET) {
    const config = getDocType(testCase.docType);

    // Retrieval half
    const retrieved = retrieve(testCase.query, { docType: testCase.docType, k: K });
    const retrievedDocIds = [...new Set(retrieved.map((c) => c.docId))];
    const hitDocIds = testCase.expectDocIds.filter((id) => retrievedDocIds.includes(id));
    const missedDocIds = testCase.expectDocIds.filter((id) => !retrievedDocIds.includes(id));
    const retrievalHit = hitDocIds.length > 0;

    let reciprocalRank = 0;
    for (let i = 0; i < retrieved.length; i++) {
      if (testCase.expectDocIds.includes(retrieved[i].docId)) {
        reciprocalRank = 1 / (i + 1);
        break;
      }
    }

    // Generation half (deterministic engine over the case's real input)
    const genChunks = withSids(
      retrieve(
        Object.values(testCase.input).join(" "),
        { docType: testCase.docType, k: 6 }
      )
    );
    const draft = config.demoCompose(testCase.input, genChunks, {
      number: `${config.numberPrefix}TEST`,
      date: "Eval Run",
    });
    const validSids = new Set(genChunks.map((c) => c.sid));
    const { report } = validateDraft(draft, validSids);

    const passed =
      retrievalHit &&
      report.schemaValid &&
      report.citationCoverage >= testCase.minCitationCoverage;

    results.push({
      caseId: testCase.id,
      name: testCase.name,
      docType: testCase.docType,
      retrievalHit,
      reciprocalRank,
      hitDocIds,
      missedDocIds,
      citationCoverage: report.citationCoverage,
      schemaValid: report.schemaValid,
      passed,
    });
  }

  const n = results.length || 1;
  const summary: EvalSummary = {
    totalCases: results.length,
    passed: results.filter((r) => r.passed).length,
    hitRateAtK: results.filter((r) => r.retrievalHit).length / n,
    mrr: results.reduce((a, r) => a + r.reciprocalRank, 0) / n,
    avgCitationCoverage: results.reduce((a, r) => a + r.citationCoverage, 0) / n,
    schemaPassRate: results.filter((r) => r.schemaValid).length / n,
    k: K,
    results,
    judge: null,
  };

  // Live Mode bonus: LLM-as-judge over a small sample of composed drafts.
  if (isLiveMode() && GOLDEN_SET.length > 0) {
    try {
      const sample = GOLDEN_SET.slice(0, 2);
      let total = 0;
      const notes: string[] = [];
      for (const testCase of sample) {
        const config = getDocType(testCase.docType);
        const chunks = withSids(
          retrieve(Object.values(testCase.input).join(" "), {
            docType: testCase.docType,
            k: 6,
          })
        );
        const draft = config.demoCompose(testCase.input, chunks, {
          number: `${config.numberPrefix}JUDGE`,
          date: "Eval Run",
        });
        const verdict = await judgeDraft(
          config.name,
          JSON.stringify(draft).slice(0, 8000),
          JSON.stringify(chunks.map((c) => ({ sid: c.sid, text: c.text }))).slice(0, 8000)
        );
        total += verdict.score;
        if (verdict.notes) notes.push(verdict.notes);
      }
      summary.judge = {
        model: MODEL,
        avgScore: total / sample.length,
        notes: notes.join(" "),
      };
    } catch {
      summary.judge = null;
    }
  }

  return summary;
}
