"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Recherche dans la documentation.
 *
 * La doc développeur est longue : cette barre permet de sauter directement à la bonne section.
 * L'index est fourni par la page (voir INDEX_RECHERCHE dans app/console/docs/page.tsx) plutôt que
 * dérivé du DOM — on maîtrise ainsi les mots-clés (un développeur cherchera « 401 », « quota » ou
 * « X-BC-Api-Key », qui ne sont pas forcément dans les titres).
 *
 * Raccourcis : `/` ou `Ctrl/⌘ + K` pour ouvrir, ↑/↓ pour parcourir, Entrée pour aller à la section,
 * Échap pour fermer.
 */
export type EntreeRecherche = {
  /** `id` de la section cible (ancre). */
  id: string;
  /** Titre affiché dans les résultats. */
  titre: string;
  /** Section parente, affichée en contexte à droite. */
  categorie: string;
  /** Termes supplémentaires pris en compte par la recherche, non affichés. */
  motsCles?: string;
};

/** Retire les accents pour que « clé » trouve « cle » et inversement. */
function normaliser(valeur: string): string {
  return valeur
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export default function DocsSearch({ entrees }: { entrees: EntreeRecherche[] }) {
  const [requete, setRequete] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const [surligne, setSurligne] = useState(0);
  const conteneurRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const resultats = useMemo(() => {
    const q = normaliser(requete.trim());
    if (!q) return [];
    const mots = q.split(/\s+/);
    return entrees
      .map((e) => {
        const cible = normaliser(`${e.titre} ${e.categorie} ${e.motsCles ?? ""}`);
        // Tous les mots saisis doivent apparaître (recherche conjonctive, comme sur les vraies docs).
        if (!mots.every((m) => cible.includes(m))) return null;
        // Un titre qui commence par la requête remonte en tête, puis les titres qui la contiennent.
        const titre = normaliser(e.titre);
        const score = titre.startsWith(q) ? 0 : titre.includes(q) ? 1 : 2;
        return { entree: e, score };
      })
      .filter((r): r is { entree: EntreeRecherche; score: number } => r !== null)
      .sort((a, b) => a.score - b.score)
      .slice(0, 8)
      .map((r) => r.entree);
  }, [requete, entrees]);

  useEffect(() => setSurligne(0), [requete]);

  // Fermeture au clic extérieur.
  useEffect(() => {
    function auClic(e: MouseEvent) {
      if (conteneurRef.current && !conteneurRef.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", auClic);
    return () => document.removeEventListener("mousedown", auClic);
  }, []);

  // Raccourcis globaux : « / » et Ctrl/⌘+K placent le focus dans la recherche.
  useEffect(() => {
    function auClavier(e: KeyboardEvent) {
      const cible = e.target as HTMLElement | null;
      const saisieEnCours =
        cible && (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA" || cible.isContentEditable);
      if ((e.key === "/" && !saisieEnCours) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        inputRef.current?.focus();
        setOuvert(true);
      }
    }
    document.addEventListener("keydown", auClavier);
    return () => document.removeEventListener("keydown", auClavier);
  }, []);

  function allerA(entree: EntreeRecherche) {
    const el = document.getElementById(entree.id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    // Repère visuel bref : sans cela, sauter au milieu d'une longue page est désorientant.
    el.classList.add("ring-2", "ring-brand", "ring-offset-4", "rounded-sm");
    window.setTimeout(() => el.classList.remove("ring-2", "ring-brand", "ring-offset-4", "rounded-sm"), 1400);
    setOuvert(false);
    setRequete("");
    inputRef.current?.blur();
  }

  function auClavierInput(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOuvert(false);
      inputRef.current?.blur();
      return;
    }
    if (!resultats.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSurligne((i) => (i + 1) % resultats.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSurligne((i) => (i - 1 + resultats.length) % resultats.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      allerA(resultats[surligne]);
    }
  }

  const afficheResultats = ouvert && requete.trim().length > 0;

  return (
    <div ref={conteneurRef} className="relative mx-auto w-full max-w-xl">
      <div className="relative">
        <svg
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          ref={inputRef}
          value={requete}
          onChange={(e) => {
            setRequete(e.target.value);
            setOuvert(true);
          }}
          onFocus={() => setOuvert(true)}
          onKeyDown={auClavierInput}
          placeholder="Rechercher dans la documentation…"
          aria-label="Rechercher dans la documentation"
          className="h-11 w-full border border-line bg-surface pl-10 pr-16 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-brand"
        />
        {!requete && (
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-lg border border-line bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted">
            /
          </kbd>
        )}
        {requete && (
          <button
            type="button"
            onClick={() => {
              setRequete("");
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted hover:text-ink"
          >
            Effacer
          </button>
        )}
      </div>

      {afficheResultats && (
        <div className="absolute z-40 mt-1.5 w-full rounded-xl border border-line bg-surface shadow-lg">
          {resultats.length === 0 ? (
            <div className="px-4 py-3 text-[13px] text-muted">
              Aucun résultat pour « <span className="text-ink">{requete}</span> ». Essayez un code d&apos;erreur
              (401, 422), un en-tête (X-BC-Api-Key) ou un mot-clé (quota, opération, acteur).
            </div>
          ) : (
            <ul>
              {resultats.map((r, i) => (
                <li key={`${r.id}-${r.titre}`}>
                  <button
                    type="button"
                    onMouseEnter={() => setSurligne(i)}
                    onClick={() => allerA(r)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors",
                      i !== 0 && "border-t border-line",
                      i === surligne ? "bg-tint" : "bg-surface hover:bg-subtle"
                    )}
                  >
                    <span className="min-w-0 truncate text-[13.5px] text-ink">{r.titre}</span>
                    <span className="flex-none text-[11px] uppercase tracking-wider text-muted">{r.categorie}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-3 border-t border-line bg-subtle px-4 py-1.5 text-[10.5px] text-muted">
            <span>↑↓ parcourir</span>
            <span>↵ aller</span>
            <span>Échap fermer</span>
          </div>
        </div>
      )}
    </div>
  );
}
