"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Sommaire de documentation avec scroll-spy.
 *
 * Le sommaire est **paramétré par la page appelante** : deux documentations coexistent
 * (`/docs`, publique, et `/console/docs`, développeur connecté) et n'ont pas les mêmes sections.
 * Passer les entrées en props évite qu'une modification de l'une casse les ancres de l'autre.
 *
 * Note : l'encart « Swagger UI » a été retiré le 31/07/2026 — le Swagger du Business Core décrit
 * l'API interne de la plateforme (routes d'administration comprises) et n'a pas à être exposé aux
 * développeurs.
 */
export type DocsNavItem = {
  id: string;
  label: string;
  enfants?: { id: string; label: string }[];
};

export default function DocsNav({ items }: { items: DocsNavItem[] }) {
  const [active, setActive] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    const ids = items.flatMap((n) => [n.id, ...(n.enfants?.map((e) => e.id) ?? [])]);
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-15% 0px -75% 0px", threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  return (
    <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pb-6">
      <div className="font-mono text-[12px] uppercase tracking-wider text-muted">Documentation</div>
      <nav className="mt-4 flex flex-col border-l border-line">
        {items.map((n) => (
          <div key={n.id} className="flex flex-col">
            <a
              href={`#${n.id}`}
              className={cn(
                "-ml-px border-l-2 px-4 py-2 text-sm transition-all",
                active === n.id
                  ? "border-brand font-medium text-ink"
                  : "border-transparent text-muted hover:border-line hover:text-ink"
              )}
            >
              {n.label}
            </a>
            {n.enfants?.map((e) => (
              <a
                key={e.id}
                href={`#${e.id}`}
                className={cn(
                  "-ml-px border-l-2 py-1.5 pl-7 pr-4 text-[13px] transition-all",
                  active === e.id
                    ? "border-brand font-medium text-ink"
                    : "border-transparent text-muted hover:border-line hover:text-ink"
                )}
              >
                {e.label}
              </a>
            ))}
          </div>
        ))}
      </nav>
    </div>
  );
}
