"use client";

import { useEffect, useState } from "react";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import Reveal from "@/components/Reveal";
import { ButtonLink } from "@/components/Button";
import { IconCheck } from "@/components/icons";
import { getPlans, type Plan } from "@/lib/api";
import { cn } from "@/lib/cn";

/**
 * Tarifs publics (visiteur non connecté).
 *
 * Les plans proviennent de `GET /v1/plans` (endpoint public) : ce sont EXACTEMENT ceux que
 * l'administrateur a enregistrés dans sa console — quota, prix, devise, nombre d'applications.
 * Cette page affichait auparavant une liste écrite en dur (« Sur mesure », « Sur devis », des prix
 * en euros alors que la plateforme facture en XAF) qui ne correspondait à rien de réel et divergeait
 * de la console développeur.
 *
 * Le clic transmet le plan visé à l'inscription (`?plan=CODE`). Le compte est toujours créé en
 * gratuit — un plan payant s'active uniquement après un paiement confirmé — mais l'intention est
 * conservée pour amener le développeur au bon endroit juste après sa connexion.
 */
function fmt(n: number): string {
  return n.toLocaleString("fr-FR");
}

function CarteTarif({ plan, recommande }: { plan: Plan; recommande: boolean }) {
  const gratuit = plan.prixMensuel <= 0;
  const nom = plan.libelle && plan.libelle.trim() ? plan.libelle : plan.code;
  const appsIllimitees = plan.applicationsIllimitees === true || plan.applicationsMax === -1;
  const afficherApps = plan.applicationsMax !== undefined && plan.applicationsMax !== null;

  return (
    <div
      className={cn(
        "group flex h-full flex-col border border-line bg-white p-8 transition-all duration-200 hover:-translate-y-1.5 hover:border-brand hover:shadow-pop",
        recommande && "border-t-2 border-t-brand shadow-card"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold text-ink transition-colors group-hover:text-brand">
          {nom}
        </h3>
        {recommande && (
          <span className="flex-none border border-brand/30 bg-brand/5 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-brand">
            Recommandé
          </span>
        )}
      </div>

      {/* Prix réel, dans la devise réelle */}
      <div className="mt-6 font-display text-4xl font-bold text-ink">
        {gratuit ? (
          <>
            0<span className="ml-1.5 text-base font-medium text-muted">{plan.devise} / mois</span>
          </>
        ) : (
          <>
            {fmt(plan.prixMensuel)}
            <span className="ml-1.5 text-base font-medium text-muted">{plan.devise} / mois</span>
          </>
        )}
      </div>

      <ul className="mt-7 flex-1 space-y-3">
        <li className="flex gap-2.5 text-sm text-body">
          <IconCheck className="mt-0.5 h-4 w-4 flex-none text-ok" />
          <span>
            {plan.illimite ? (
              <strong className="text-ink">Requêtes illimitées</strong>
            ) : (
              <>
                <strong className="text-ink">{fmt(plan.quotaMensuel)} requêtes</strong> par mois
              </>
            )}
          </span>
        </li>
        <li className="flex gap-2.5 text-sm text-body">
          <IconCheck className="mt-0.5 h-4 w-4 flex-none text-ok" />
          <span>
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
          </span>
        </li>
        {afficherApps && (
          <li className="flex gap-2.5 text-sm text-body">
            <IconCheck className="mt-0.5 h-4 w-4 flex-none text-ok" />
            <span>
              {appsIllimitees ? (
                <strong className="text-ink">Applications illimitées</strong>
              ) : (
                <>
                  <strong className="text-ink">
                    {fmt(plan.applicationsMax as number)} application
                    {(plan.applicationsMax as number) > 1 ? "s" : ""}
                  </strong>{" "}
                  autorisée{(plan.applicationsMax as number) > 1 ? "s" : ""}
                </>
              )}
            </span>
          </li>
        )}
      </ul>

      <ButtonLink
        href={`/login?tab=register&plan=${encodeURIComponent(plan.code)}`}
        variant={recommande ? "primary" : "secondary"}
        className="mt-8 w-full"
      >
        {gratuit ? "Commencer gratuitement" : `Choisir ${nom}`}
      </ButtonLink>
    </div>
  );
}

export default function PricingPage() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    getPlans()
      .then(setPlans)
      .catch(() => setErreur(true));
  }, []);

  // Plan « recommandé » = le moins cher parmi les payants (mise en avant honnête, sans valeur en dur).
  const payants = (plans ?? []).filter((p) => p.prixMensuel > 0);
  const recommande = payants.length
    ? payants.reduce((a, b) => (b.prixMensuel < a.prixMensuel ? b : a)).code
    : null;

  // Gratuits d'abord, puis par prix croissant : la progression se lit naturellement.
  const ordonnes = [...(plans ?? [])].sort((a, b) => a.prixMensuel - b.prixMensuel);

  return (
    <>
      <PageHeader
        eyebrow="Tarifs"
        title="Un plan pour chaque étape."
        description="Commencez gratuitement, passez à l'échelle quand vous êtes prêt. Tous les comptes démarrent sur le plan gratuit."
      />
      <Container className="py-14">
        {erreur && (
          <div className="mx-auto max-w-lg border-l-2 border-danger bg-danger/5 px-4 py-3 text-sm text-danger">
            Impossible de charger les tarifs pour le moment. Réessayez dans quelques instants.
          </div>
        )}

        {!plans && !erreur && (
          <div className="grid gap-6 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[420px] animate-pulse border border-line bg-white" />
            ))}
          </div>
        )}

        {plans && plans.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-3">
            {ordonnes.map((p, i) => (
              <Reveal key={p.code} delay={i * 100} className="h-full">
                <CarteTarif plan={p} recommande={p.code === recommande} />
              </Reveal>
            ))}
          </div>
        )}

        <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-muted">
          Votre compte est créé sur le <strong className="text-ink">plan gratuit</strong>. Le passage à un
          plan supérieur se fait depuis votre console, après paiement par mobile money — le quota est
          débloqué dès que le paiement est confirmé.
        </p>
      </Container>
    </>
  );
}
