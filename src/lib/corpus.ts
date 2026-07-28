import fs from "fs";
import path from "path";
import type { CorpusDoc } from "./types";

const CORPUS_DIR = path.join(process.cwd(), "src", "data", "corpus");

/**
 * Load every corpus document from src/data/corpus/*.json.
 * Each file contains a CorpusDoc[]. Sorted by id for deterministic indexing.
 */
export function loadCorpus(): CorpusDoc[] {
  if (!fs.existsSync(CORPUS_DIR)) return [];
  const docs: CorpusDoc[] = [];
  for (const file of fs.readdirSync(CORPUS_DIR).sort()) {
    if (!file.endsWith(".json")) continue;
    try {
      const raw = fs.readFileSync(path.join(CORPUS_DIR, file), "utf-8");
      const parsed = JSON.parse(raw) as CorpusDoc[];
      for (const doc of parsed) {
        if (doc && typeof doc.id === "string" && typeof doc.body === "string") {
          docs.push({
            ...doc,
            tags: Array.isArray(doc.tags) ? doc.tags : [],
            docTypes: Array.isArray(doc.docTypes) ? doc.docTypes : [],
          });
        }
      }
    } catch {
      // A malformed corpus file should never take the app down —
      // skip it and keep serving the rest of the knowledge base.
      continue;
    }
  }
  docs.sort((a, b) => a.id.localeCompare(b.id));
  return docs;
}
