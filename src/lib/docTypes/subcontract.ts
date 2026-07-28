import type { DocTypeConfig } from "../types";
import { clauseSection, kv, missingInputFlags } from "./demoKit";

/**
 * Subcontract Agreement — turns a buyout decision into a full subcontract
 * package assembled from Meridian's master terms. Mirrors rfi.ts.
 */
export const subcontractConfig: DocTypeConfig = {
  id: "subcontract",
  name: "Subcontract Agreement",
  shortName: "SC",
  tagline: "Turn a buyout decision into an execution-ready subcontract package.",
  description:
    "Enter the awarded scope from estimating and the commercial terms from the buyout. CivilFLOW retrieves Meridian's master subcontract clauses — flow-down, payment and retainage, insurance, indemnification, safety, warranty, and termination — and assembles a complete subcontract with an Exhibit A scope of work, citing every clause it pulled from the master terms.",
  numberPrefix: "SC-2026-",
  fields: [
    { key: "project", label: "Project", kind: "text", placeholder: "Cedar Ridge K-8 School — Phase 2", required: true, half: true },
    { key: "subcontractor", label: "Subcontractor", kind: "text", placeholder: "Cascade Interior Systems LLC", required: true, half: true },
    { key: "trade", label: "Trade", kind: "select", options: ["Concrete", "Earthwork & Utilities", "Electrical", "Plumbing", "Drywall & Finishes", "Roofing"], half: true },
    { key: "contractValue", label: "Contract Value", kind: "text", placeholder: "$486,200.00", half: true },
    { key: "scope", label: "Scope of Work — Inclusions", kind: "textarea", placeholder: "Describe the work included: systems, areas, quantities, and any furnish/install split…", required: true },
    { key: "exclusions", label: "Exclusions", kind: "textarea", placeholder: "Work explicitly excluded from this subcontract…" },
    { key: "specSections", label: "Governing Spec Sections", kind: "text", placeholder: "09 21 16, 09 29 00, 09 91 23", half: true },
    { key: "startDate", label: "Anticipated Start", kind: "text", placeholder: "September 14, 2026", half: true },
    { key: "retainageOverride", label: "Retainage", kind: "select", options: ["Standard (10% reducing to 5%)", "Flat 5%", "Flat 10%"], half: true },
  ],
  samples: [
    {
      label: "Drywall & finishes buyout",
      values: {
        project: "Larkspur Commons Tenant Improvement",
        subcontractor: "Cascade Interior Systems LLC",
        trade: "Drywall & Finishes",
        contractValue: "$486,200.00",
        scope:
          "Furnish and install all metal stud framing, gypsum board, insulation, taping, and Level 4 finish for tenant floors 2 through 4 per the contract documents, including shaft wall assemblies at elevator cores, fire-rated partitions per the door and partition schedules on A-601, in-wall backing for casework and wall-mounted equipment, and patching at MEP penetrations. Includes hoisting, layout from Meridian-provided control lines, and daily cleanup to Meridian's dumpsters.",
        exclusions:
          "Painting and wall coverings (separate contract), ceilings and acoustical grid, in-wall blocking for owner-furnished AV equipment not shown on the contract documents, firestopping of MEP penetrations by others, and temporary protection of finished surfaces after acceptance.",
        specSections: "09 21 16, 09 22 16, 09 29 00",
        startDate: "September 14, 2026",
        retainageOverride: "Standard (10% reducing to 5%)",
      },
    },
    {
      label: "Earthwork & utilities buyout",
      values: {
        project: "NW 42nd Ave Waterline Replacement",
        subcontractor: "Blue Heron Excavation, Inc.",
        trade: "Earthwork & Utilities",
        contractValue: "$1,242,750.00",
        scope:
          "Perform all trench excavation, shoring, bedding, backfill, and compaction for approximately 2,840 LF of 12-inch ductile iron waterline from STA 10+00 to STA 38+40, including potholing of existing utilities, dewatering, connection excavations at existing mains, import of pipe-zone material per Section 31 23 33, trench patch paving per city standard details, and traffic control per the approved TCP. Includes disposal of surplus and unsuitable material at a permitted facility.",
        exclusions:
          "Furnishing of pipe, fittings, and valves (Meridian-furnished), final HMA overlay and striping (by others under city contract), landscape restoration outside the trench patch limits, and utility company fees for service interruptions.",
        specSections: "31 23 16, 31 23 33, 33 11 00",
        startDate: "August 24, 2026",
        retainageOverride: "Flat 5%",
      },
    },
  ],
  retrievalHints: [
    "master subcontract agreement flow-down provisions",
    "progress payment retainage schedule of values",
    "subcontractor insurance additional insured requirements",
    "indemnification hold harmless",
    "termination for default convenience disputes",
    "subcontractor warranty of work",
  ],
  systemPrompt: `You draft subcontract agreements for Meridian Builders Inc., a commercial general contractor.
An effective subcontract binds the subcontractor to the prime contract through clear flow-down language, defines the scope of work precisely enough that neither party can claim surprise, and states the commercial terms — contract value, retainage, insurance, and warranty — without ambiguity. Scope inclusions and exclusions come verbatim from the buyout; legal and commercial terms come from Meridian's master subcontract language, never improvised. Do not soften or paraphrase master clause language.
Structure the document as sections: "Agreement Summary", "Scope of Work — Exhibit A", "Flow-Down & Contract Documents", "Payment Terms & Retainage", "Insurance Requirements", "Indemnification", "Safety", "Schedule & Delays", "Warranty", "Termination & Disputes".`,

  demoCompose(input, chunks, ctx) {
    const project = input.project?.trim() || "[TO BE CONFIRMED]";
    const subcontractor = input.subcontractor?.trim() || "[TO BE CONFIRMED]";
    const trade = input.trade?.trim() || "General Trades";
    const contractValue = input.contractValue?.trim();
    const retainage = input.retainageOverride?.trim() || "Standard (10% reducing to 5%)";

    const scopeBody = [
      "INCLUSIONS:",
      input.scope?.trim() ||
        "[TO BE CONFIRMED — paste the awarded scope of work from the buyout.]",
      "EXCLUSIONS:",
      input.exclusions?.trim() ||
        "None listed. [Confirm scope boundaries with estimating before execution.]",
      input.specSections?.trim()
        ? `The Work shall conform to the following specification sections: ${input.specSections.trim()}.`
        : null,
    ]
      .filter(Boolean)
      .join("\n\n");

    const flags = [
      ...missingInputFlags(input, [
        { key: "project", label: "Project" },
        { key: "subcontractor", label: "Subcontractor" },
        { key: "scope", label: "Scope of Work — Inclusions" },
      ]),
    ];
    if (!contractValue) {
      flags.push({
        severity: "critical",
        field: "Agreement Summary",
        note: "Contract value was not provided — the value must be confirmed against the buyout before execution.",
      });
    }
    if (!input.exclusions?.trim()) {
      flags.push({
        severity: "info",
        field: "Scope of Work — Exhibit A",
        note: "No exclusions listed — confirm scope boundaries with estimating so gaps and overlaps with adjacent trades are intentional.",
      });
    }
    if (retainage !== "Standard (10% reducing to 5%)") {
      flags.push({
        severity: "warning",
        field: "Payment Terms & Retainage",
        note: `Non-standard retainage selected (${retainage}) — deviation from the master terms requires PM approval before the subcontract is issued.`,
      });
    }
    if (!input.specSections?.trim()) {
      flags.push({
        severity: "warning",
        field: "Scope of Work — Exhibit A",
        note: "No governing spec sections listed — Exhibit A should reference the specification sections that define the quality standard for this trade.",
      });
    }

    return {
      docType: "subcontract",
      number: ctx.number,
      title: `Subcontract Agreement — ${trade}`,
      date: ctx.date,
      fields: [
        kv("Project", input.project),
        kv("Subcontract Number", ctx.number, ctx.number),
        kv("Subcontractor", input.subcontractor),
        kv("Trade", input.trade, "General Trades"),
        kv("Contract Value", input.contractValue),
        kv("Retainage", retainage, retainage),
        kv("Anticipated Start", input.startDate),
        kv("Spec Sections", input.specSections),
      ],
      sections: [
        {
          heading: "Agreement Summary",
          body: `This Subcontract Agreement (${ctx.number}) is made as of ${ctx.date} between Meridian Builders Inc. ("Contractor") and ${subcontractor} ("Subcontractor") for the ${trade} scope of work on the project known as ${project}. The subcontract sum is ${
            contractValue || "[TO BE CONFIRMED]"
          }, subject to additions and deductions by Change Order as provided in the Subcontract Documents.${
            input.startDate?.trim()
              ? ` Subcontractor's on-site work is anticipated to commence on or about ${input.startDate.trim()}.`
              : ""
          }`,
          citations: [],
        },
        {
          heading: "Scope of Work — Exhibit A",
          body: scopeBody,
          citations: [],
        },
        clauseSection("Flow-Down & Contract Documents", chunks, {
          tags: ["flow-down", "scope-of-work", "precedence"],
          intro:
            "The Subcontract Documents consist of this Agreement, the Prime Contract, the drawings and specifications, and all exhibits. Subcontractor is bound to Contractor by the following master terms:",
        }),
        clauseSection("Payment Terms & Retainage", chunks, {
          tags: ["payment-terms", "retainage"],
          intro: `Retainage for this subcontract: ${retainage}. Payment shall be administered per the following master terms:`,
        }),
        clauseSection("Insurance Requirements", chunks, {
          tags: ["insurance"],
          intro:
            "Before commencing the Work, Subcontractor shall furnish certificates evidencing the following coverages:",
        }),
        clauseSection("Indemnification", chunks, {
          tags: ["indemnification"],
        }),
        clauseSection("Safety", chunks, {
          tags: ["safety"],
          intro:
            "Subcontractor is solely responsible for the safety of its Work and its employees, and shall comply with the following:",
        }),
        clauseSection("Schedule & Delays", chunks, {
          tags: ["schedule"],
          intro:
            "Time is of the essence. Subcontractor shall perform the Work in accordance with the Project schedule as reasonably updated by Contractor:",
        }),
        clauseSection("Warranty", chunks, {
          tags: ["warranty"],
        }),
        clauseSection("Termination & Disputes", chunks, {
          tags: ["termination", "disputes"],
        }),
      ],
      flags,
    };
  },
};
