import type { DraftDocument } from "./types";

/** Serialize a draft to portable Markdown for export. */
export function draftToMarkdown(draft: DraftDocument): string {
  const lines: string[] = [
    `# ${draft.title}`,
    "",
    `**${draft.number}** · ${draft.date}`,
    "",
    ...draft.fields.map((f) => `- **${f.label}:** ${f.value}`),
    "",
  ];
  for (const section of draft.sections) {
    lines.push(`## ${section.heading}`, "", section.body);
    if (section.citations.length > 0) {
      lines.push("", `_Sources: ${section.citations.join(", ")}_`);
    }
    lines.push("");
  }
  if (draft.flags.length > 0) {
    lines.push("---", "", "## Review Flags", "");
    for (const flag of draft.flags) {
      lines.push(`- **[${flag.severity.toUpperCase()}] ${flag.field}:** ${flag.note}`);
    }
  }
  return lines.join("\n");
}
