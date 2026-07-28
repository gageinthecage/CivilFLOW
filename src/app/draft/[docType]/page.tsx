import { notFound } from "next/navigation";
import { DOC_TYPES, isDocTypeId } from "@/lib/docTypes";
import DocumentStudio from "@/components/DocumentStudio";

export function generateStaticParams() {
  return [{ docType: "po" }, { docType: "subcontract" }, { docType: "rfi" }];
}

export default async function DraftPage({
  params,
}: {
  params: Promise<{ docType: string }>;
}) {
  const { docType } = await params;
  if (!isDocTypeId(docType)) notFound();
  const config = DOC_TYPES[docType];

  return (
    <div className="px-6 py-8 lg:px-10">
      <header className="mb-6">
        <div className="font-mono text-[11px] uppercase tracking-widest text-accent">
          {config.numberPrefix}···· · drafting studio
        </div>
        <h1 className="mt-1 font-display text-4xl font-bold tracking-wide">
          {config.name}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-300">
          {config.description}
        </p>
      </header>
      <DocumentStudio docTypeId={docType} />
    </div>
  );
}
