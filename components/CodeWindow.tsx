"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconCopy, IconCheck } from "./icons";

/** Extrait de code, avec bouton pour le copier. Il défile sur le côté et n'élargit jamais la page. */
export default function CodeWindow({ filename, lang, copyText, children, className }: {
  filename?: string;
  lang?: string;
  copyText?: string;
  children?: ReactNode;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText!);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* presse-papiers refusé par le navigateur : le texte reste sélectionnable */
    }
  }

  return (
    <div className={cn("min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-700 bg-night text-slate-200", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2 text-[13px] text-slate-400">
        <span className="truncate">{filename ?? lang}</span>
        {copyText && (
          <button type="button" onClick={copy} aria-label={copied ? "Code copié" : "Copier le code"}
            className="inline-flex flex-none items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-white/10 hover:text-white">
            {copied ? <IconCheck className="h-3.5 w-3.5 text-emerald-400" /> : <IconCopy className="h-3.5 w-3.5" />}
            {copied ? "Copié" : "Copier"}
          </button>
        )}
      </div>
      <pre className="overflow-x-auto whitespace-pre p-4 font-mono text-[12px] leading-relaxed sm:text-[13px]" tabIndex={0}>{children}</pre>
    </div>
  );
}
