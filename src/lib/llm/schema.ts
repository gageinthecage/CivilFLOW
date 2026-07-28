// JSON Schema for Claude structured outputs (output_config.format).
// Structured-output rules: every object needs `required` covering all
// properties and `additionalProperties: false`.

export const DRAFT_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "Formal document title" },
    fields: {
      type: "array",
      description: "Header metadata rows (project, vendor, ship-to, ...)",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "string" },
        },
        required: ["label", "value"],
        additionalProperties: false,
      },
    },
    sections: {
      type: "array",
      description: "Ordered body sections of the document",
      items: {
        type: "object",
        properties: {
          heading: { type: "string" },
          body: { type: "string", description: "Section text. Ground every substantive statement in the provided sources." },
          citations: {
            type: "array",
            description: "Source handles (e.g. \"S1\") that ground this section. Cite only handles that appear in the provided sources.",
            items: { type: "string" },
          },
        },
        required: ["heading", "body", "citations"],
        additionalProperties: false,
      },
    },
    flags: {
      type: "array",
      description: "Items a human reviewer must confirm before issuing this document — assumptions made, missing information, unusual terms.",
      items: {
        type: "object",
        properties: {
          severity: { type: "string", enum: ["info", "warning", "critical"] },
          field: { type: "string" },
          note: { type: "string" },
        },
        required: ["severity", "field", "note"],
        additionalProperties: false,
      },
    },
  },
  required: ["title", "fields", "sections", "flags"],
  additionalProperties: false,
} as const;
