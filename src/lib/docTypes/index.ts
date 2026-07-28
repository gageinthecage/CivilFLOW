import type { DocTypeConfig, DocTypeId } from "../types";
import { rfiConfig } from "./rfi";
import { poConfig } from "./po";
import { subcontractConfig } from "./subcontract";

export const DOC_TYPES: Record<DocTypeId, DocTypeConfig> = {
  po: poConfig,
  subcontract: subcontractConfig,
  rfi: rfiConfig,
};

export const DOC_TYPE_LIST: DocTypeConfig[] = [poConfig, subcontractConfig, rfiConfig];

export function getDocType(id: string): DocTypeConfig {
  const config = DOC_TYPES[id as DocTypeId];
  if (!config) throw new Error(`Unknown document type: ${id}`);
  return config;
}

export function isDocTypeId(id: string): id is DocTypeId {
  return id === "po" || id === "subcontract" || id === "rfi";
}
