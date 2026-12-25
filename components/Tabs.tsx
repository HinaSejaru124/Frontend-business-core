"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TabItem = {
  id: string;
  label: string;
  content: ReactNode;
};

/**
 * Barre d'onglets horizontale, état porté par l'URL (`?tab=`) — partageable et compatible avec le
 * bouton retour. Seul l'onglet actif est monté : le chargement des données de chaque onglet ne se
 * déclenche donc qu'à son ouverture (les `useEffect` des composants d'onglet ne tournent qu'une fois
 * rendus). Style aligné sur l'onglet Audit existant (soulignement bleu sous l'onglet actif).
 */
export default function Tabs({
  items,
  paramName = "tab",
}: {
  items: TabItem[];
  paramName?: string;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const demande = searchParams.get(paramName);
  const actif = items.some((i) => i.id === demande) ? (demande as string) : items[0]?.id;

  function selectionner(id: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set(paramName, id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const courant = items.find((i) => i.id === actif) ?? items[0];

  return (
    <div>
      <div role="tablist" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line">
        {items.map((o) => (
          <button
            key={o.id}
            type="button"
            role="tab"
            id={`onglet-${o.id}`}
            aria-selected={actif === o.id}
            aria-controls="onglet-contenu"
            onClick={() => selectionner(o.id)}
            className={cn(
              "relative whitespace-nowrap px-4 py-2.5 text-sm font-semibold transition-colors",
              actif === o.id ? "text-brand" : "text-muted hover:text-ink"
            )}
          >
            {o.label}
            {actif === o.id && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-brand" />}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="onglet-contenu" aria-labelledby={`onglet-${courant?.id}`} className="mt-6">{courant?.content}</div>
    </div>
  );
}
