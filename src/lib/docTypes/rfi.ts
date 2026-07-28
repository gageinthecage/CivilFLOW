import type { DocTypeConfig } from "../types";
import { clauseSection, kv, missingInputFlags, pickChunks } from "./demoKit";

/**
 * Request for Information — the pattern doc-type config.
 * po.ts and subcontract.ts follow this exact structure.
 */
export const rfiConfig: DocTypeConfig = {
  id: "rfi",
  name: "Request for Information",
  shortName: "RFI",
  tagline: "Turn a field conflict into a formal, answerable question.",
  description:
    "Describe the conflict or ambiguity from the field. CivilFLOW retrieves the governing spec sections and past RFIs, then drafts a formal RFI with a precise question, referenced documents, a proposed resolution, and cost/schedule impact flags.",
  numberPrefix: "RFI-2026-",
  fields: [
    { key: "project", label: "Project", kind: "text", placeholder: "Cedar Ridge K-8 School — Phase 2", required: true, half: true },
    { key: "toParty", label: "Directed To (Architect/Engineer)", kind: "text", placeholder: "Hargrove & Lin Architects — Attn: J. Lin, AIA", half: true },
    { key: "discipline", label: "Discipline", kind: "select", options: ["Structural", "Civil / Sitework", "Architectural", "Mechanical", "Electrical", "Plumbing"], half: true },
    { key: "specSection", label: "Related Spec Section / Drawing", kind: "text", placeholder: "03 30 00, S-201", half: true },
    { key: "question", label: "Field Condition & Question", kind: "textarea", placeholder: "Describe what was found in the field, why it conflicts with the documents, and what you need answered…", required: true },
    { key: "proposed", label: "Proposed Resolution (optional)", kind: "textarea", placeholder: "What the field team recommends, if anything…" },
    { key: "impact", label: "Anticipated Impact", kind: "select", options: ["None known", "Potential cost impact", "Potential schedule impact", "Potential cost and schedule impact"], half: true },
    { key: "needBy", label: "Response Needed By", kind: "text", placeholder: "August 8, 2026", half: true },
  ],
  samples: [
    {
      label: "Footing rebar conflict",
      values: {
        project: "Cedar Ridge K-8 School — Phase 2",
        toParty: "Hargrove & Lin Architects — Attn: J. Lin, AIA",
        discipline: "Structural",
        specSection: "03 30 00 / S-201",
        question:
          "Grid line C footings F-4 are detailed on S-201 with (6) #6 bars each way, but the footing schedule on S-001 calls for (8) #6 bars each way at the same mark. Footings at grids C-3 through C-7 are formed and ready for inspection. Which detail governs? Rebar is on site for either configuration.",
        proposed:
          "Field recommends following the footing schedule on S-001 ((8) #6 each way) as the more conservative reading, pending confirmation.",
        impact: "Potential schedule impact",
        needBy: "August 8, 2026",
      },
    },
    {
      label: "Storm line grade conflict",
      values: {
        project: "NW 42nd Ave Waterline Replacement",
        toParty: "Pace Civil Engineering — Attn: R. Okafor, PE",
        discipline: "Civil / Sitework",
        specSection: "33 41 00 / C-304",
        question:
          "Existing 18\" storm main at STA 14+60 was potholed at elevation 212.4, which is 1.1 ft higher than shown on C-304. Maintaining the designed 0.5% grade on the new 12\" storm lateral would create a conflict at the crossing. How should the crossing be resolved?",
        proposed:
          "Field recommends deflecting the new lateral under the existing main with 45° fittings and maintaining minimum clearance per spec, subject to engineer approval.",
        impact: "Potential cost and schedule impact",
        needBy: "August 1, 2026",
      },
    },
  ],
  retrievalHints: [
    "request for information procedure",
    "specification section",
    "submittal shop drawing conflict",
    "contract documents precedence",
  ],
  systemPrompt: `You draft formal Requests for Information (RFIs) for a commercial general contractor.
An effective RFI states the field condition objectively, asks one precisely answerable question, references the governing documents, and — when the field team has one — presents a proposed resolution the design team can simply approve. Do not editorialize about fault. Keep the question section tight enough that the reviewer can answer it in one sitting.
Structure the document as sections: "Field Condition", "Question", "Referenced Documents", "Proposed Resolution", "Cost / Schedule Impact", "Response Required By".`,

  demoCompose(input, chunks, ctx) {
    const specChunks = pickChunks(chunks, { category: "spec", limit: 2 });
    const referenced = [
      input.specSection?.trim() ? `Contract documents: ${input.specSection.trim()}.` : null,
      ...specChunks.map(
        (c) => `${c.docTitle} (${c.source}) — retrieved as governing reference.`
      ),
    ]
      .filter(Boolean)
      .join("\n\n");

    const impact = input.impact?.trim() || "None known";
    const flags = [
      ...missingInputFlags(input, [
        { key: "project", label: "Project" },
        { key: "question", label: "Field Condition & Question" },
        { key: "needBy", label: "Response Needed By" },
      ]),
    ];
    if (impact.includes("cost") || impact.includes("Cost")) {
      flags.push({
        severity: "warning",
        field: "Cost / Schedule Impact",
        note: "Potential cost impact indicated — confirm whether a change-order log entry should be opened concurrently with this RFI.",
      });
    }
    if (!input.proposed?.trim()) {
      flags.push({
        severity: "info",
        field: "Proposed Resolution",
        note: "No proposed resolution provided. RFIs with a recommended answer typically turn around faster.",
      });
    }

    return {
      docType: "rfi",
      number: ctx.number,
      title: `Request for Information — ${input.discipline?.trim() || "General"}`,
      date: ctx.date,
      fields: [
        kv("Project", input.project),
        kv("RFI Number", ctx.number, ctx.number),
        kv("Directed To", input.toParty),
        kv("Discipline", input.discipline, "General"),
        kv("Referenced Documents", input.specSection),
        kv("Response Needed By", input.needBy),
      ],
      sections: [
        {
          heading: "Field Condition",
          body:
            input.question?.trim() ||
            "[TO BE CONFIRMED — describe the observed field condition.]",
          citations: [],
        },
        {
          heading: "Question",
          body:
            "Please confirm the governing requirement for the condition described above and advise how the contractor is to proceed.",
          citations: [],
        },
        {
          heading: "Referenced Documents",
          body:
            referenced ||
            "[TO BE CONFIRMED — list the governing drawings and specification sections.]",
          citations: specChunks.map((c) => c.sid),
        },
        {
          heading: "Proposed Resolution",
          body:
            input.proposed?.trim() ||
            "No resolution proposed by the field. Direction is requested from the design team.",
          citations: [],
        },
        clauseSection("Governing Standard (Retrieved)", chunks, {
          intro:
            "The following company-standard / specification language was retrieved as relevant to this condition:",
          limit: 2,
        }),
        {
          heading: "Cost / Schedule Impact",
          body: `Anticipated impact at time of submission: ${impact}. The contractor reserves the right to submit a change-order request should the response direct work beyond the contract documents.`,
          citations: [],
        },
      ],
      flags,
    };
  },
};
