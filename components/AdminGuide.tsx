"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { IconClose, IconHelp } from "@/components/icons";
import { cn } from "@/lib/cn";

/**
 * Guide d'utilisation du poste de pilotage administrateur.
 *
 * Décrit ce que chaque section mesure réellement et comment la lire. Le contenu colle à ce que les
 * écrans affichent vraiment (indicateurs, catégories de requêtes, comptabilité) : il ne promet aucune
 * fonctionnalité inexistante.
 */
type Section = { titre: string; intro: string; points: { t: string; d: string }[] };

const SECTIONS: Section[] = [
  {
    titre: "À quoi sert ce poste de pilotage",
    intro:
      "Il donne une vue d'ensemble de la plateforme : qui l'utilise, ce qui est consommé, ce qui est facturé et ce qui est réellement encaissé. C'est l'outil de décision (tarifs, quotas, incidents) — pas un outil de développement.",
    points: [
      { t: "Périmètre", d: "Tous les développeurs et toutes leurs applications, tous tenants confondus." },
      { t: "Fraîcheur", d: "Les chiffres sont calculés à la demande, à chaque ouverture de la page." },
    ],
  },
  {
    titre: "Les indicateurs de tête",
    intro: "Sept chiffres qui résument l'état de la plateforme à l'instant présent.",
    points: [
      { t: "Développeurs", d: "Comptes inscrits ; « dont bloqués » = comptes ayant atteint leur quota mensuel." },
      { t: "Applications", d: "Instances créées par l'ensemble des développeurs." },
      { t: "Clés API actives / révoquées", d: "Une application ne porte qu'une clé active à la fois ; les révoquées sont conservées pour l'audit." },
      { t: "Requêtes (total)", d: "Toutes catégories confondues — facturables ou non. Voir la répartition plus bas." },
      { t: "CA théorique", d: "Ce que rapporteraient les forfaits en cours si tout était payé." },
      { t: "Encaissé réel", d: "Ce qui a effectivement été payé et confirmé par la passerelle." },
      { t: "Taux d'erreur", d: "Part des requêtes en échec ce mois. Au-delà de 1 %, une alerte se déclenche." },
    ],
  },
  {
    titre: "Comprendre les requêtes",
    intro:
      "C'est la métrique sur laquelle repose la facturation. Toutes les requêtes ne se valent pas : seule une part est facturable.",
    points: [
      { t: "Facturable", d: "Une application cliente consomme l'API avec sa clé API. C'est le seul cas facturé au développeur." },
      { t: "Non facturable", d: "La navigation d'un développeur dans sa console, les appels internes de la plateforme et la télémétrie que les applications remontent sur leur propre fonctionnement." },
      { t: "À retenir", d: "Un écart entre « requêtes totales » et « facturables » est normal : il mesure l'activité de conception, pas la consommation." },
    ],
  },
  {
    titre: "Comptabilité et revenus",
    intro: "L'onglet Comptabilité distingue toujours ce qui est facturé de ce qui est encaissé.",
    points: [
      { t: "Facturé", d: "Montant dû au titre des forfaits actifs sur la période." },
      { t: "Encaissé", d: "Paiements réellement confirmés par la passerelle (mobile money ou carte)." },
      { t: "En attente", d: "Paiement lancé mais non encore validé par le payeur — ni un échec, ni un encaissement." },
      { t: "Écart", d: "Facturé moins encaissé = recouvrement à suivre. Une alerte le signale automatiquement." },
    ],
  },
  {
    titre: "Trafic, développeurs et tarifs",
    intro: "Les autres onglets permettent d'agir, pas seulement d'observer.",
    points: [
      { t: "Trafic", d: "Détail des requêtes dans le temps, par catégorie et par application — utile pour diagnostiquer un pic ou une panne." },
      { t: "Développeurs", d: "Fiche par compte : forfait, consommation, applications et clés. C'est ici qu'on débloque un compte." },
      { t: "Tarifs", d: "Définition des forfaits : prix, quota mensuel de requêtes et nombre d'applications autorisées. Ces valeurs alimentent directement la console des développeurs et la page publique des tarifs." },
    ],
  },
  {
    titre: "Alertes et anomalies",
    intro: "Les signaux qui demandent une décision, remontés automatiquement.",
    points: [
      { t: "Taux d'erreur élevé", d: "Au-delà de 1 % sur le mois : à corréler avec l'onglet Trafic." },
      { t: "Développeurs bloqués", d: "Quota atteint : leurs clés API renvoient une erreur tant qu'ils ne changent pas de forfait." },
      { t: "Recouvrement incomplet", d: "Des forfaits actifs n'ont pas été payés intégralement." },
    ],
  },
];

export default function AdminGuide() {
  const [ouvert, setOuvert] = useState(false);
  const [monte, setMonte] = useState(false);

  useEffect(() => setMonte(true), []);

  useEffect(() => {
    if (!ouvert) return;
    const precedent = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function auClavier(e: KeyboardEvent) {
      if (e.key === "Escape") setOuvert(false);
    }
    window.addEventListener("keydown", auClavier);
    return () => {
      document.body.style.overflow = precedent;
      window.removeEventListener("keydown", auClavier);
    };
  }, [ouvert]);

  const panneau = (
    <div
      className="fixed inset-0 z-[200] grid place-items-center bg-ink/60 p-4 backdrop-blur-md"
      onClick={() => setOuvert(false)}
    >
      <div
        className="max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-glow md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-brand">Aide</div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
              Comment lire ce tableau de bord
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              Ce que chaque section mesure, et comment l&apos;interpréter.
            </p>
          </div>
          <button
            onClick={() => setOuvert(false)}
            className="grid h-9 w-9 flex-none place-items-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink"
            aria-label="Fermer le guide"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-8">
          {SECTIONS.map((s) => (
            <section key={s.titre}>
              <h3 className="font-display text-[15px] font-bold text-ink">{s.titre}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-body">{s.intro}</p>
              <dl className="mt-3 space-y-2">
                {s.points.map((p) => (
                  <div key={p.t} className="flex gap-2.5">
                    <span className="mt-2 h-1 w-1 flex-none rounded-full bg-brand" aria-hidden />
                    <div className="min-w-0">
                      <dt className="inline text-[13.5px] font-semibold text-ink">{p.t} — </dt>
                      <dd className="inline text-[13.5px] leading-relaxed text-body">{p.d}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        title="Comment lire ce tableau de bord"
        aria-label="Aide : comment lire ce tableau de bord"
        className={cn(
          "grid h-9 w-9 flex-none place-items-center rounded-full border border-line bg-white text-muted",
          "transition-colors hover:border-brand hover:text-brand"
        )}
      >
        <IconHelp className="h-4 w-4" />
      </button>
      {ouvert && monte && typeof document !== "undefined" && createPortal(panneau, document.body)}
    </>
  );
}
