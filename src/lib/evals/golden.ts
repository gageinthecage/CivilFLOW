import type { EvalCase } from "../types";

/**
 * Golden eval set for CivilFLOW.
 *
 * Each case exercises both halves of the harness (see runner.ts):
 *  1. Retrieval — `query` is phrased the way a superintendent or project
 *     engineer would actually ask, with enough lexical overlap with the
 *     target corpus docs for BM25 + hashed lexical embeddings to rank them.
 *     A hit on ANY doc in `expectDocIds` counts (hit@5).
 *  2. Generation — `input` is a complete form payload for the doc type's
 *     deterministic composer; the draft is audited for schema validity and
 *     citation coverage against `minCitationCoverage`.
 *
 * Coverage thresholds are intentionally conservative because the composers
 * leave user-input sections (field condition, scope, line items) uncited by
 * design: the RFI composer cites at most 2 of 6 sections (~0.33), the PO
 * composer 4–5 of 7 (~0.57+), and the subcontract composer 8 of 10 (0.8).
 */
export const GOLDEN_SET: EvalCase[] = [
  // ── RFI ────────────────────────────────────────────────────────────────────
  {
    id: "rfi-footing-rebar-conflict",
    name: "RFI — structural detail vs. footing schedule rebar conflict",
    docType: "rfi",
    query:
      "Structural detail and the footing schedule show different rebar counts at the same gridline, and the thickened slab edge detail conflicts too — which detail governs for the cast-in-place concrete pour?",
    expectDocIds: ["ex-rfi-concrete-detail-conflict", "spec-033000"],
    input: {
      project: "Cedar Ridge K-8 School — Phase 2",
      toParty: "Hargrove & Lin Architects — Attn: R. Lin, AIA",
      discipline: "Structural",
      specSection: "03 30 00 / S-201, S-001",
      question:
        "Footings F-4 along Gridline C are detailed on S-201 with (6) #6 bars each way, but the footing schedule on S-001 calls for (8) #6 bars each way at the same mark. Footings at Grids C-3 through C-7 are formed and scheduled for placement next week. Please confirm which reinforcing configuration governs.",
      proposed:
        "Field recommends placing (8) #6 each way per the S-001 footing schedule as the more conservative reading, pending confirmation.",
      impact: "Potential schedule impact",
      needBy: "August 7, 2026",
    },
    minCitationCoverage: 0.3,
  },
  {
    id: "rfi-response-time-precedence",
    name: "RFI — response time and order of precedence",
    docType: "rfi",
    query:
      "How many calendar days does the architect have to respond to an RFI, and what is the order of precedence of the contract documents when the drawings conflict with the specifications?",
    expectDocIds: ["spec-012613"],
    input: {
      project: "Larkspur Commons Tenant Improvement",
      toParty: "Foundry Design Group — Attn: Project Architect",
      discipline: "Architectural",
      specSection: "01 26 13 / A-601",
      question:
        "The partition schedule on A-601 shows partition type P-4 as a full-height rated assembly, while Specification Section 09 29 00 describes the same corridor partitions as terminating at the ceiling with a smoke baffle. The documents conflict and the order of precedence is unclear for this condition. Which requirement governs, and does the more stringent requirement apply until resolved?",
      proposed: "",
      impact: "None known",
      needBy: "August 4, 2026",
    },
    minCitationCoverage: 0.3,
  },
  {
    id: "rfi-gas-main-storm-conflict",
    name: "RFI — potholed gas main conflicts with storm crossing",
    docType: "rfi",
    query:
      "We potholed an existing gas main about two feet off the profile elevation and it conflicts directly with the proposed storm line crossing — this looks like a differing site condition, how should the storm crossing be resolved?",
    expectDocIds: ["ex-rfi-underground-utility-conflict", "spec-334100"],
    input: {
      project: "NW 42nd Ave Waterline Replacement",
      toParty: "Pace Civil Engineering — Attn: D. Okafor, PE",
      discipline: "Civil / Sitework",
      specSection: "33 41 00 / C-310",
      question:
        "While potholing ahead of the storm crossing at STA 22+40, the crew exposed an active 4-inch steel gas main at elevation 191.2, approximately 1.8 feet lower than shown on the profile. The proposed 18-inch storm invert at the crossing is 191.6, placing the storm pipe in direct conflict with the gas main. The gas utility states the main cannot be relocated this season. Please advise the design resolution for the crossing.",
      proposed:
        "Field recommends raising the storm invert through the crossing with two vertical deflections and maintaining 12 inches of clear separation from the gas main, subject to the Engineer's hydraulic capacity check.",
      impact: "Potential cost and schedule impact",
      needBy: "July 31, 2026",
    },
    minCitationCoverage: 0.3,
  },
  {
    id: "rfi-gyp-finish-level",
    name: "RFI — Level 5 gypsum finish under critical lighting",
    docType: "rfi",
    query:
      "Corridor walls are scheduled for gloss paint under critical lighting — do we need a Level 5 gypsum board finish and a mock-up panel per GA-214 instead of the Level 4 shown in the finish schedule?",
    expectDocIds: ["spec-092900"],
    input: {
      project: "Larkspur Commons Tenant Improvement",
      toParty: "Foundry Design Group — Attn: Project Architect",
      discipline: "Architectural",
      specSection: "09 29 00 / A-611",
      question:
        "The room finish schedule on A-611 calls for Level 4 finish at the third-floor corridor walls, but the reflected ceiling plan shows continuous wall-wash fixtures and the paint schedule lists an eggshell-gloss product. Section 09 29 00 requires Level 5 where critical lighting or gloss finishes are scheduled, with a mock-up panel for finish levels 4 and higher. Please confirm the required finish level at these corridors and whether a mock-up is required before production taping.",
      proposed:
        "Field recommends Level 5 at the wall-washed corridor elevations only, with a 100 SF mock-up reviewed under final lighting before proceeding.",
      impact: "Potential cost impact",
      needBy: "August 11, 2026",
    },
    minCitationCoverage: 0.3,
  },
  {
    id: "rfi-watermain-cover-separation",
    name: "RFI — water main cover and sewer separation at crossing",
    docType: "rfi",
    query:
      "What is the minimum cover over the new 12-inch ductile iron water main, and what vertical separation is required from the sanitary sewer at the crossing — water above sewer?",
    expectDocIds: ["spec-331100"],
    input: {
      project: "NW 42nd Ave Waterline Replacement",
      toParty: "Pace Civil Engineering — Attn: D. Okafor, PE",
      discipline: "Civil / Sitework",
      specSection: "33 11 00 / C-210",
      question:
        "At the STA 31+15 crossing, holding 42 inches of cover on the new 12-inch ductile iron water main leaves only 12 inches of vertical separation above the existing sanitary sewer, versus the 18 inches required by Section 33 11 00. Lowering the sewer is outside our contract. Please advise whether the reduced separation is acceptable with additional protection, or whether the water main profile should be revised through the crossing.",
      proposed:
        "Field recommends deflecting the water main up over the sewer with restrained joints, accepting locally reduced cover of 36 inches with insulation board, subject to purveyor approval.",
      impact: "Potential schedule impact",
      needBy: "August 3, 2026",
    },
    minCitationCoverage: 0.3,
  },

  // ── Purchase Order ─────────────────────────────────────────────────────────
  {
    id: "po-ready-mix-supply",
    name: "PO — ready-mix concrete supply with batch tickets",
    docType: "po",
    query:
      "Issuing a purchase order for ready-mix concrete supply — mix designs approved before first placement, batch tickets per ASTM C94 with every load, and caps on fuel and environmental surcharges.",
    expectDocIds: ["ex-po-ready-mix-concrete", "cost-concrete-rebar"],
    input: {
      project: "Cedar Ridge K-8 School — Phase 2",
      vendor: "Cascade Ready-Mix LLC — Attn: T. Alvarez",
      shipTo: "Cedar Ridge K-8 jobsite — 4800 Cedar Ridge Rd, discharge at pump per pour plan",
      needBy: "First placement August 17, 2026; orders confirmed by 2:00 PM day prior",
      items:
        "1850, CY, 4000 psi structural mix, 3/4\" aggregate, air entrained 5-7%, ASTM C94, $171.00/CY\n" +
        "640, CY, 3000 psi slab-on-grade mix, ASTM C94, $156.00/CY\n" +
        "1, LS, winter heating/hot water charge when ambient below 40F, $14.00/CY as incurred\n" +
        "1, LS, environmental/fuel surcharge fixed at $9.50 per load, no other surcharges honored",
      quoteRef: "CRM Quote #26-1180 dated July 20, 2026",
      buyerNotes:
        "Mix designs must be stamped-approved by the Engineer of Record before first placement. Batch ticket with every load showing batch time, mix ID, water added, and truck number. Sustained 60 CY/hr placement rate for deck pours. Washington State sales tax shown as a separate line.",
    },
    minCitationCoverage: 0.35,
  },
  {
    id: "po-switchgear-long-lead",
    name: "PO — switchgear package with expediting obligations",
    docType: "po",
    query:
      "Long-lead switchgear package with a 22-week fabrication lead time from approved submittals — what production status reports and expediting obligations do we put on the purchase order to protect the delivery date?",
    expectDocIds: [
      "ex-po-electrical-switchgear",
      "clause-po-expediting-schedule",
      "cost-electrical",
    ],
    input: {
      project: "Larkspur Commons Tenant Improvement",
      vendor: "Pacific Switchgear & Controls Inc. — Attn: M. Reyes",
      shipTo: "Larkspur Commons — deliver on Meridian's written release only, floors 2-4 TI, machine offload by Meridian",
      needBy: "22 weeks from return of approved submittals; site cannot store gear early",
      items:
        "1, EA, main switchboard MSB-1, 2000A, 480/277V, 3-phase 4-wire, 65 kAIC, digital metering, $148,500.00\n" +
        "2, EA, distribution panelboards DP-1 and DP-2, 800A, $20,600.00\n" +
        "6, EA, panelboards LP-1 through LP-6, 225A, $6,480.00\n" +
        "1, LS, factory witness test, one trip for two Meridian representatives, included",
      quoteRef: "PSC Proposal #P-26-0412 rev 1, dated July 10, 2026",
      buyerNotes:
        "Shop drawings and product data due within 10 business days. Biweekly written production status reports after release, including copper and breaker component ETAs. Notify Meridian within 48 hours of any event threatening the delivery date. Progress billing 15% on approved submittals, 70% on delivery, 15% on certified test reports and O&M data.",
    },
    minCitationCoverage: 0.35,
  },
  {
    id: "po-inspection-rejection",
    name: "PO — rejection rights for nonconforming material",
    docType: "po",
    query:
      "Supplier delivered nonconforming material that failed receiving inspection — what are our rejection rights and remedies under the purchase order, and does payment or receipt count as acceptance?",
    expectDocIds: ["clause-po-inspection-acceptance"],
    input: {
      project: "NW 42nd Ave Waterline Replacement",
      vendor: "Pacific Waterworks Supply — Attn: L. Nguyen",
      shipTo: "NW 42nd Ave laydown yard — NW 42nd Ave & Emerson St staging area",
      needBy: "August 10, 2026",
      items:
        "480, LF, 12\" DI pipe, CL 52, cement-lined, push-on joint, AWWA C151, $58.40/LF\n" +
        "8, EA, 12\" MJ 22.5-degree bend, C153, with accessories, $585.00\n" +
        "12, EA, 12\" restraint gland kit, $148.00",
      quoteRef: "PWS Quote #26-3410, dated July 22, 2026",
      buyerNotes:
        "All pipe subject to receiving inspection against approved submittals before incorporation. Prior shipment included gouged cement lining — rejected loads to be replaced at seller's expense including freight. Certificates of compliance with the AWWA standard required for each shipment.",
    },
    minCitationCoverage: 0.35,
  },
  {
    id: "po-delivery-risk-of-loss",
    name: "PO — FOB jobsite, risk of loss, delivery coordination",
    docType: "po",
    query:
      "When does title and risk of loss pass on jobsite deliveries under our PO terms, and how far in advance does the vendor have to coordinate deliveries with the superintendent — 48 hours?",
    expectDocIds: ["clause-po-delivery-fob"],
    input: {
      project: "Cedar Ridge K-8 School — Phase 2",
      vendor: "Cascade Steel & Supply — Attn: D. Whitmore",
      shipTo: "Cedar Ridge K-8 jobsite — 4800 Cedar Ridge Rd, laydown area B, gate 2, deliveries 7:00-14:00",
      needBy: "August 21, 2026",
      items:
        "16, TON, #6 rebar, ASTM A615 Gr. 60, cut & bent per placing drawings R-201 through R-204, $1,255.00/TON\n" +
        "5, TON, #4 rebar, ASTM A615 Gr. 60, straight 20' lengths, $1,320.00/TON\n" +
        "300, EA, slab bolster upper (SBU), 5' lengths, $4.85\n" +
        "250, LB, 16 ga. tie wire, black annealed, $1.60",
      quoteRef: "CSS Quote #Q-8907 dated July 24, 2026",
      buyerNotes:
        "FOB jobsite, freight prepaid. Coordinate every delivery 48 hours ahead with superintendent M. Torres (503-555-0142). Packing slip with PO number and line items required with each shipment; crane access from Cedar Ridge Rd only, offloading by seller.",
    },
    minCitationCoverage: 0.35,
  },
  {
    id: "po-lien-waivers-invoicing",
    name: "PO — supplier lien waivers and conforming invoices",
    docType: "po",
    query:
      "What lien waivers and releases does a material supplier owe with each payment — conditional then unconditional — and what does a conforming invoice have to reference to start the payment clock?",
    expectDocIds: ["clause-po-lien-waivers", "clause-po-price-taxes-invoicing"],
    input: {
      project: "NW 42nd Ave Waterline Replacement",
      vendor: "Fairhaven Pipe & Hydrant Co. — Attn: S. Bergstrom",
      shipTo: "NW 42nd Ave laydown yard — staged to match trenching sequence",
      needBy: "August 14, 2026",
      items:
        "11, EA, fire hydrant assembly, 5-1/4\" MVO, per city standard, $4,150.00\n" +
        "9, EA, 12\" resilient-wedge gate valve, AWWA C509, open left, $2,890.00\n" +
        "9, EA, valve box assembly to grade, $310.00",
      quoteRef: "FPH Quote #26-0733, dated July 21, 2026",
      buyerNotes:
        "Conditional lien waiver required with each invoice, unconditional within 10 days after payment. Invoices must reference the PO number, Meridian project number and cost code, and be supported by signed delivery tickets. No retainage on material-only supply; mill certs and NSF-61 documentation with delivery.",
    },
    minCitationCoverage: 0.35,
  },

  // ── Subcontract ────────────────────────────────────────────────────────────
  {
    id: "sc-drywall-buyout",
    name: "Subcontract — drywall & metal framing buyout scope",
    docType: "subcontract",
    query:
      "Buying out the metal stud framing and drywall subcontract — scope inclusions like shaft wall at the elevator core, Level 5 finish at corridors, firestopping of the sub's own penetrations, in-wall backing, and unit prices for changes.",
    expectDocIds: ["ex-sub-drywall-scope", "cost-finishes-drywall"],
    input: {
      project: "Larkspur Commons Tenant Improvement",
      subcontractor: "Summit Interior Systems LLC",
      trade: "Drywall & Finishes",
      contractValue: "$598,300.00",
      scope:
        "Furnish and install all non-structural metal stud framing, gypsum board assemblies, and shaft wall systems at elevator and mechanical shafts for tenant floors 2 through 4, including ceiling suspension framing for hard-lid ceilings, in-wall backing per Meridian's backing plan, acoustic insulation and sealant at rated and sound-rated walls, firestopping of Subcontractor's own penetrations, Level 4 finish throughout with Level 5 at corridors and lobby feature walls, layout from Meridian-provided control lines, and daily cleanup to Meridian's dumpsters.",
      exclusions:
        "Paint and wallcovering; door frames; insulation in exterior walls; firestopping of other trades' penetrations; access doors furnished by other trades; permits; premium time except as directed in writing.",
      specSections: "09 21 16, 09 22 16, 09 29 00, 07 84 43",
      startDate: "September 8, 2026",
      retainageOverride: "Standard (10% reducing to 5%)",
    },
    minCitationCoverage: 0.35,
  },
  {
    id: "sc-site-utilities-buyout",
    name: "Subcontract — site utilities scope with trench safety",
    docType: "subcontract",
    query:
      "Site utilities subcontract scope — storm, sanitary, and water quantities, trench safety per OSHA Subpart P, rock excavation unit price, pressure testing and AWWA C651 disinfection with bacteriological samples before connection.",
    expectDocIds: ["ex-sub-site-utilities-scope", "cost-earthwork-utilities"],
    input: {
      project: "Cedar Ridge K-8 School — Phase 2",
      subcontractor: "Ridgeline Underground Inc.",
      trade: "Earthwork & Utilities",
      contractValue: "$1,296,400.00",
      scope:
        "Furnish and install complete site utility systems for Phase 2: storm drainage (approx. 2,100 LF of 12\"-24\" HDPE and RCP with catch basins and one detention structure), sanitary sewer (approx. 1,050 LF of 8\" PVC SDR-35 with manholes), domestic and fire water (approx. 1,500 LF of 8\" ductile iron Class 52 with hydrants, valves, and thrust restraint), trenching, bedding, backfill with imported pipe zone material, trench safety systems per OSHA 29 CFR 1926 Subpart P, trench dewatering, pressure testing and AWWA C651 disinfection with passing bacteriological samples, and weekly as-built redlines.",
      exclusions:
        "Utility company fees and water meters; mass grading (by others); rock excavation beyond rippable material (unit price); contaminated soil handling; landscape restoration; electrical and communications ductbanks; surface restoration outside a 24-inch trench patch width.",
      specSections: "31 23 16, 33 11 00, 33 41 00",
      startDate: "August 31, 2026",
      retainageOverride: "Flat 5%",
    },
    minCitationCoverage: 0.35,
  },
  {
    id: "sc-insurance-requirements",
    name: "Subcontract — insurance certificates before mobilization",
    docType: "subcontract",
    query:
      "What insurance certificates does the subcontractor have to deliver before mobilization — additional insured endorsements CG 20 10 and CG 20 37, primary and non-contributory, waiver of subrogation, and umbrella limits?",
    expectDocIds: ["clause-sub-insurance"],
    input: {
      project: "Cedar Ridge K-8 School — Phase 2",
      subcontractor: "Cascade Electric Company",
      trade: "Electrical",
      contractValue: "$2,140,000.00",
      scope:
        "Complete Division 26 electrical systems for the classroom wing and gymnasium: building power distribution, feeders and branch wiring, lighting and controls, fire alarm rough-in, and receive/offload/set/terminate of Meridian pre-purchased switchgear, including all permits, inspections, torque records, and insulation-resistance testing before energization.",
      exclusions:
        "Pre-purchase cost of switchgear and generator (Meridian-furnished); temporary power beyond maintenance of Meridian's existing temp system; low-voltage tele/data cabling by owner's vendor; utility company fees.",
      specSections: "26 05 19, 26 24 13, 26 51 00",
      startDate: "October 5, 2026",
      retainageOverride: "Flat 5%",
    },
    minCitationCoverage: 0.35,
  },
  {
    id: "sc-payment-retainage",
    name: "Subcontract — pay-when-paid and retainage step-down",
    docType: "subcontract",
    query:
      "How soon after the Owner pays do we have to pay the sub under the pay-when-paid clause, and when does retainage step down from 10 percent to 5 percent at 50 percent completion?",
    expectDocIds: ["clause-sub-payment-retainage"],
    input: {
      project: "Larkspur Commons Tenant Improvement",
      subcontractor: "Bridgetown Plumbing Co.",
      trade: "Plumbing",
      contractValue: "$184,500.00",
      scope:
        "Furnish and install complete plumbing systems for two break rooms on floors 2 and 3: domestic water piping and valves, sanitary waste and vent, fixtures per the approved fixture schedule, insulation, water heaters, tie-ins to base-building risers coordinated with the landlord's engineer, and witnessed hydrostatic testing before concealment.",
      exclusions:
        "Base-building riser upgrades; fire sprinkler work (separate contract); core drilling outside 6:00 PM to 6:00 AM night-work windows without prior approval; owner-furnished appliances (connection included).",
      specSections: "22 11 16, 22 40 00",
      startDate: "September 21, 2026",
      retainageOverride: "Standard (10% reducing to 5%)",
    },
    minCitationCoverage: 0.35,
  },
];
