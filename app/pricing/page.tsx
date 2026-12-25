"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Container from "@/components/Container";
import { Banner } from "@/components/Feedback";
import PageHeader from "@/components/PageHeader";
import PlanCard from "@/components/PlanCard";
import { getPlans, type Plan } from "@/lib/api";

/** Forfaits enregistrés par l'administration (`GET /v1/plans`, public). Le choix se confirme dans la console. */
export default function PricingPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    getPlans()
      .then(setPlans)
      .catch(() => setErreur(true));
  }, []);

  return (
    <>
      <PageHeader title="Tarifs" description="Chaque compte commence avec le forfait gratuit. Vous changez de forfait dans votre console, quand vous en avez besoin." />
      <Container className="py-12">
        {erreur && <Banner variant="error">Impossible de charger les tarifs pour le moment. Réessayez dans quelques instants.</Banner>}
        {!erreur && (
          <div className="grid gap-6 md:grid-cols-3" aria-busy={!plans}>
            {plans
              ? plans.map((p) => (
                  <PlanCard key={p.code} plan={p} libelleBouton={p.code === "FREE" ? "Commencer" : undefined}
                    onChoisir={() => router.push(p.prixMensuel > 0 ? `/console/pricing?plan=${encodeURIComponent(p.code)}` : "/console")} />
                ))
              : [0, 1, 2].map((i) => <div key={i} className="h-72 animate-pulse rounded-xl border border-line bg-subtle" />)}
          </div>
        )}
        <p className="mt-8 text-sm text-muted">
          Seules les requêtes envoyées par vos applications avec leur clé d&apos;API comptent dans le quota. Le nouveau forfait s&apos;ouvre dès que le paiement est confirmé.
        </p>
      </Container>
    </>
  );
}
