"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Dashboard", mono: "00" },
  { href: "/draft/po", label: "Purchase Order", mono: "PO" },
  { href: "/draft/subcontract", label: "Subcontract", mono: "SC" },
  { href: "/draft/rfi", label: "Request for Info", mono: "RFI" },
  { href: "/knowledge", label: "Knowledge Base", mono: "KB" },
  { href: "/evals", label: "Eval Harness", mono: "EV" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-ink-700 bg-ink-950 lg:flex">
      <Link href="/" className="block border-b border-ink-700 px-6 py-6">
        <div className="font-display text-2xl font-bold tracking-wide">
          CIVIL<span className="text-accent">FLOW</span>
        </div>
        <div className="mt-1 font-mono text-[11px] uppercase tracking-widest text-ink-400">
          AI document engine
        </div>
      </Link>

      <nav className="flex-1 space-y-1 px-3 py-5">
        <div className="px-3 pb-2 font-mono text-[10px] uppercase tracking-widest text-ink-500">
          Workspace
        </div>
        {NAV.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-ink-800 text-ink-100"
                  : "text-ink-300 hover:bg-ink-850 hover:text-ink-100"
              }`}
            >
              <span
                className={`inline-flex w-9 justify-center rounded border py-0.5 font-mono text-[10px] tracking-wider ${
                  active
                    ? "border-accent/60 text-accent"
                    : "border-ink-600 text-ink-400 group-hover:border-ink-500"
                }`}
              >
                {item.mono}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-ink-700 px-6 py-5">
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-500">
          Pipeline
        </div>
        <div className="mt-2 text-xs leading-relaxed text-ink-400">
          Hybrid RAG · structured outputs · grounded citations · eval harness
        </div>
        <div className="mt-3 text-xs text-ink-500">
          Built by <span className="text-ink-300">Gage Boyd</span>
        </div>
      </div>
    </aside>
  );
}
