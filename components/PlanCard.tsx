"use client";

import { Button } from "@/components/Button";
import { IconCheck } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { Plan } from "@/lib/api";

/**
 * Carte d'un forfait, partagée par la page « Tarifs & Consommation » et la modale de changement de
 * plan — un seul rendu, donc aucune divergence possible entre les deux écrans.
 *
 * Présentation : le **prix** est l'information principale (c'est ce que le développeur cherche
 * d'abord), suivi d'une liste d'avantages à coches vertes. L'ancienne version mettait le nombre de
 * requêtes en gros et le prix en petit texte gris, ce qui rendait le forfait illisible.
 *
 * Chaque ligne provient du paramétrage administrateur (`businesscore.billing.plans.*`) : une valeur
 * non définie n'est simplement pas affichée, on n'invente rien.
 */
function fmt(n: number): string {
  return n.toLocaleString("fr-FR");
}

function Avantage({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <IconCheck className="mt-0.5 h-4 w-4 flex-none text-ok" />
      <span className="text-[13.5px] leading-relaxed text-body">{children}</span>
    </li>
  );
}

export default function PlanCard({
  plan,
  actuel,
  enCours = false,
  onChoisir,
  compact = false,
}: {
  plan: Plan;
  actuel: boolean;
  /** Affiche l'état « en cours » sur le bouton de ce plan. */
  enCours?: boolean;
  onChoisir: (code: string) => void;
  /** Version resserrée pour la modale (3 cartes côte à côte). */
  compact?: boolean;
}) {
  const gratuit = plan.prixMensuel <= 0;
  const nom = plan.libelle && plan.libelle.trim() ? plan.libelle : plan.code;
  // -1 (ou le drapeau dédié) = illimité ; undefined = l'administrateur n'a rien paramétré → on n'affiche pas la ligne.
  const appsIllimitees = plan.applicationsIllimitees === true || plan.applicationsMax === -1;
  const afficherApps = plan.applicationsMax !== undefined && plan.applicationsMax !== null;

  return (
    <div
      className={cn(
        "flex flex-col border bg-white transition-shadow",
        compact ? "p-5" : "p-6",
        actuel ? "border-brand shadow-card" : "border-line hover:shadow-card"
      )}
    >
      {/* En-tête : nom du forfait + marqueur du plan courant */}
      <div className="flex items-center justify-between gap-2">
        <span className={cn("font-display font-bold text-ink", compact ? "text-base" : "text-lg")}>{nom}</span>
        {actuel && (
          <span className="flex-none border border-brand/35 bg-brand/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand">
            Actuel
          </span>
        )}
      </div>

      {/* Prix — information principale, bien lisible */}
      <div className="mt-4">
        {gratuit ? (
          <div className={cn("font-display font-bold text-ink", compact ? "text-2xl" : "text-3xl")}>Gratuit</div>
        ) : (
          <div className="flex items-baseline gap-1.5">
            <span className={cn("font-display font-bold text-ink", compact ? "text-2xl" : "text-3xl")}>
              {fmt(plan.prixMensuel)}
            </span>
            <span className="text-[13px] font-medium text-muted">{plan.devise}</span>
            <span className="text-[13px] text-muted">/ mois</span>
          </div>
        )}
      </div>

      {/* Avantages — une coche verte par caractéristique paramétrée */}
      <ul className={cn("space-y-2.5 border-t border-line", compact ? "mt-4 pt-4" : "mt-5 pt-5")}>
        <Avantage>
          {plan.illimite ? (
            <>
              <strong className="text-ink">Requêtes illimitées</strong> par mois
            </>
          ) : (
            <>
              <strong className="text-ink">{fmt(plan.quotaMensuel)} requêtes</strong> par mois
            </>
          )}
        </Avantage>

        <Avantage>
          {gratuit ? (
            <>
              <strong className="text-ink">Aucun frais</strong> — pour démarrer et tester
            </>
          ) : (
            <>
              <strong className="text-ink">
                {fmt(plan.prixMensuel)} {plan.devise}
              </strong>{" "}
              par mois, par mobile money
            </>
          )}
        </Avantage>

        {afficherApps && (
          <Avantage>
            {appsIllimitees ? (
              <>
                <strong className="text-ink">Applications illimitées</strong>
              </>
            ) : (
              <>
                <strong className="text-ink">
                  {fmt(plan.applicationsMax as number)} application
                  {(plan.applicationsMax as number) > 1 ? "s" : ""}
                </strong>{" "}
                autorisée{(plan.applicationsMax as number) > 1 ? "s" : ""}
              </>
            )}
          </Avantage>
        )}
      </ul>

      <div className="mt-5 flex-1" />

      {actuel ? (
        <Button variant="secondary" size="sm" disabled className="w-full">
          Votre plan
        </Button>
      ) : (
        <Button size="sm" className="w-full" disabled={enCours} onClick={() => onChoisir(plan.code)}>
          {enCours ? "Ouverture…" : gratuit ? `Revenir à ${nom}` : `Passer à ${nom}`}
        </Button>
      )}
    </div>
  );
}
