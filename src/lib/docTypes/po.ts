import type { DocTypeConfig } from "../types";
import { clauseSection, kv, missingInputFlags, pickChunks } from "./demoKit";

/**
 * Purchase Order — config-driven doc type.
 * Mirrors the structure of rfi.ts (the pattern config).
 */
export const poConfig: DocTypeConfig = {
  id: "po",
  name: "Purchase Order",
  shortName: "PO",
  tagline: "Turn a vendor quote and a field need into an issued PO on Meridian's terms.",
  description:
    "Paste the line items from the vendor quote and the delivery need. CivilFLOW retrieves Meridian's standard purchase terms — delivery, FOB, inspection, taxes, certifications — and drafts a complete Purchase Order with the order grounded in company-standard clause language, flagging anything that must be confirmed before issuance.",
  numberPrefix: "PO-2026-",
  fields: [
    { key: "project", label: "Project", kind: "text", placeholder: "Cedar Ridge K-8 School — Phase 2", required: true, half: true },
    { key: "vendor", label: "Vendor", kind: "text", placeholder: "Cascade Steel & Supply — Attn: D. Whitmore", required: true, half: true },
    { key: "shipTo", label: "Ship To", kind: "text", placeholder: "Jobsite laydown area — gate 2, deliveries 7:00–14:00", half: true },
    { key: "needBy", label: "Need-By Date", kind: "text", placeholder: "August 14, 2026", half: true },
    { key: "items", label: "Items", kind: "textarea", placeholder: "One line per item: qty, unit, description, unit price if known", required: true },
    { key: "quoteRef", label: "Quote Reference", kind: "text", placeholder: "Vendor quote # and date", half: true },
    { key: "buyerNotes", label: "Buyer Notes (optional)", kind: "textarea", placeholder: "Delivery coordination, cert requirements, contacts…" },
  ],
  samples: [
    {
      label: "Rebar package — Area B footings",
      values: {
        project: "Cedar Ridge K-8 School — Phase 2",
        vendor: "Cascade Steel & Supply — Attn: D. Whitmore",
        shipTo: "Cedar Ridge K-8 jobsite — 4180 Cedar Ridge Rd, laydown area B (deliveries 7:00–14:00)",
        needBy: "August 14, 2026",
        items:
          "12, TON, #6 rebar, ASTM A615 Gr. 60, cut & bent per placing drawings R-102, $1,240.00/TON\n" +
          "4, TON, #4 rebar, ASTM A615 Gr. 60, straight 20' lengths, $1,310.00/TON\n" +
          "150, EA, slab bolster upper (SBU), 5' lengths, $4.85\n" +
          "200, LB, 16 ga. tie wire, black annealed, $1.60",
        quoteRef: "CSS Quote #Q-8841 dated July 18, 2026",
        buyerNotes:
          "Mill certs required with each delivery. Coordinate delivery 48 hours ahead with superintendent (M. Torres, 503-555-0142). Crane access from Cedar Ridge Rd only.",
      },
    },
    {
      label: "Ductile iron pipe & fittings",
      values: {
        project: "NW 42nd Ave Waterline Replacement",
        vendor: "Pacific Waterworks Supply — Attn: L. Nguyen",
        shipTo: "NW 42nd Ave laydown yard — NW 42nd Ave & Emerson St staging area",
        needBy: "August 3, 2026",
        items:
          "640, LF, 12\" DI pipe, CL 52, cement-lined, push-on joint, AWWA C151, $58.40/LF\n" +
          "6, EA, 12\" MJ 45° bend, C153, with accessories, $612.00\n" +
          "4, EA, 12\" resilient-wedge gate valve, AWWA C509, open left, $2,890.00\n" +
          "2, EA, fire hydrant assembly, 5-1/4\" MVO, per city standard, $4,150.00\n" +
          "14, EA, 12\" restraint gland kit, $148.00",
        quoteRef: "PWS Quote #26-3317 rev 2, dated July 15, 2026",
        buyerNotes:
          "All materials must be NSF 61 certified and appear on the city's approved materials list. Deliveries staged to match trenching sequence — no more than 200 LF of pipe on site at once.",
      },
    },
  ],
  retrievalHints: [
    "purchase order terms and conditions",
    "delivery FOB point freight risk of loss",
    "inspection acceptance rejected goods",
    "sales and use tax invoicing payment terms",
    "material certifications mill certs submittals",
  ],
  systemPrompt: `You draft Purchase Orders for a commercial general contractor (Meridian Builders Inc.).
An effective PO leaves nothing to interpretation at the receiving dock or in accounts payable: every line item carries a quantity, unit, and description matching the vendor quote; the delivery point, FOB terms, and acceptance rights are stated; and the order incorporates the company's standard purchase terms so a dispute never turns on the vendor's boilerplate. State pricing exactly as quoted — never estimate or infer a price — and flag anything unpriced for confirmation. Professional, direct register; no marketing language.
Structure the document as sections: "Order Summary", "Items & Pricing", "Delivery & FOB", "Inspection & Acceptance", "Price, Taxes & Invoicing", "Certifications & Submittals", "General Terms".`,

  demoCompose(input, chunks, ctx) {
    const project = input.project?.trim() || "[PROJECT TO BE CONFIRMED]";
    const vendor = input.vendor?.trim() || "[VENDOR TO BE CONFIRMED]";
    const vendorName = vendor.split("—")[0]?.trim() || vendor;
    const shipTo = input.shipTo?.trim() || project;
    const needBy = input.needBy?.trim();
    const quoteRef = input.quoteRef?.trim();
    const buyerNotes = input.buyerNotes?.trim();

    const itemLines = (input.items ?? "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    // Deterministic pricing heuristics over the raw item lines.
    const hasPricing = itemLines.some((l) => /\$\s*\d/.test(l));
    let estimatedTotal = 0;
    for (const line of itemLines) {
      const qty = line.match(/^(\d+(?:\.\d+)?)/)?.[1];
      const price = line.match(/\$\s*([\d,]+(?:\.\d+)?)/)?.[1];
      if (qty && price) {
        estimatedTotal += parseFloat(qty) * parseFloat(price.replace(/,/g, ""));
      }
    }

    const summaryBody = [
      `Meridian Builders Inc. ("Buyer") issues this Purchase Order to ${vendor} ("Seller") for the project ${project}. Materials are to be delivered to ${shipTo}${needBy ? `, with delivery required no later than ${needBy}` : ""}.`,
      quoteRef
        ? `Pricing is per ${quoteRef}, which is incorporated by reference. In the event of conflict between the quote and this Purchase Order, this Purchase Order governs.`
        : "No vendor quote is referenced for this order — pricing below must be independently confirmed.",
      buyerNotes ? `Buyer notes: ${buyerNotes}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");

    const itemsBody =
      itemLines.length > 0
        ? itemLines.map((l, i) => `${i + 1}. ${l}`).join("\n") +
          "\n\nQuantities and unit prices are as entered by the buyer and must match the referenced vendor quote line-for-line before issuance."
        : "[TO BE CONFIRMED — no line items were provided. Enter one line per item: qty, unit, description, unit price.]";

    const deliverySection = clauseSection("Delivery & FOB", chunks, {
      tags: ["delivery", "fob"],
      intro: "Delivery is subject to Meridian's standard purchase terms:",
      limit: 2,
    });
    const inspectionSection = clauseSection("Inspection & Acceptance", chunks, {
      tags: ["inspection", "acceptance"],
      intro:
        "Goods are subject to inspection and acceptance at the delivery point per the following:",
      limit: 2,
    });
    const pricingSection = clauseSection("Price, Taxes & Invoicing", chunks, {
      tags: ["taxes", "payment-terms"],
      intro: "Pricing, tax treatment, and invoicing are governed by the following:",
      limit: 2,
    });
    const certsSection = clauseSection("Certifications & Submittals", chunks, {
      tags: ["material-certs", "submittals"],
      intro:
        "Seller shall furnish the certifications and submittals required below with or before delivery:",
      limit: 2,
    });

    const usedSids = new Set(
      [deliverySection, inspectionSection, pricingSection, certsSection].flatMap(
        (s) => s.citations
      )
    );
    const remainingClauses = pickChunks(chunks, { category: "clause" }).filter(
      (c) => !usedSids.has(c.sid)
    );
    const generalSection = clauseSection("General Terms", remainingClauses, {
      intro:
        "This Purchase Order additionally incorporates the following Meridian standard terms:",
      limit: 3,
      fallbackBody:
        "This Purchase Order is subject to Meridian Builders Inc. Standard Purchase Order Terms and Conditions. [TO BE CONFIRMED — no additional standard clause language was retrieved; attach the current standard terms before issuing.]",
    });

    const flags = [
      ...missingInputFlags(input, [
        { key: "project", label: "Project" },
        { key: "vendor", label: "Vendor" },
        { key: "items", label: "Items" },
      ]),
    ];
    if (itemLines.length > 0 && !hasPricing) {
      flags.push({
        severity: "warning",
        field: "Items & Pricing",
        note: "No unit pricing detected in the item lines — pricing must be confirmed against the vendor quote before this PO is issued.",
      });
    }
    if (!needBy) {
      flags.push({
        severity: "warning",
        field: "Need-By Date",
        note: "No need-by date provided — the vendor cannot be held to a delivery commitment without one.",
      });
    }
    if (!quoteRef) {
      flags.push({
        severity: "info",
        field: "Quote Reference",
        note: "No vendor quote referenced — attach the vendor quote so pricing and lead times are contractually anchored.",
      });
    }
    if (estimatedTotal > 25000) {
      flags.push({
        severity: "info",
        field: "Order Value",
        note: `Estimated order value is approximately $${Math.round(estimatedTotal).toLocaleString("en-US")} — confirm project-manager approval per Meridian's procurement authority matrix before issuing.`,
      });
    }

    return {
      docType: "po",
      number: ctx.number,
      title: `Purchase Order — ${vendorName}`,
      date: ctx.date,
      fields: [
        kv("Project", input.project),
        kv("PO Number", ctx.number, ctx.number),
        kv("Vendor", input.vendor),
        kv("Ship To", input.shipTo, project),
        kv("Need-By Date", input.needBy),
        kv("Quote Reference", input.quoteRef, "[NONE — see flags]"),
      ],
      sections: [
        { heading: "Order Summary", body: summaryBody, citations: [] },
        { heading: "Items & Pricing", body: itemsBody, citations: [] },
        deliverySection,
        inspectionSection,
        pricingSection,
        certsSection,
        generalSection,
      ],
      flags,
    };
  },
};
