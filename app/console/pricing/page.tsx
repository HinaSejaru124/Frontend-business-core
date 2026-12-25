"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getDashboard,
  getPlans,
  finalizePlan,
  ApiError,
  type Dashboard,
  type Plan,
  type UpgradeResult,
  type Charge,
} from "@/lib/api";
import { Button } from "@/components/Button";
import PlanCard from "@/components/PlanCard";
import UpgradeModal from "@/components/UpgradeModal";
import DonutChart from "@/components/DonutChart";
import { useAuth } from "@/lib/auth-context";
import { jourCourt, pourcent } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * Tarifs & Consommation — vue propre au développeur connecté (résolu côté backend via le JWT :
 * un autre développeur voit son propre plan, sa propre conso, ses propres clés).
 *
 * Tout est réel : plan et quota viennent de GET /v1/dashboard, le catalogue de GET /v1/plans, et le
 * changement de plan de POST /v1/plan/upgrade (paiement par la passerelle du kernel). Le comptage des requêtes est réel (chaque appel par clé API est compté).
 */
function Sparkline({ points }: { points: { jour: string; total: number }[] }) {
  const max = Math.max(1, ...points.map((p) => p.total));
  return (
    <div className="flex h-20 items-end gap-[3px]">
      {points.map((p) => (
        <div
          key={p.jour}
          className={cn("flex-1 rounded-sm", p.total > 0 ? "bg-ok" : "bg-line")}
          style={{ height: p.total > 0 ? `${Math.max(6, (p.total / max) * 100)}%` : "4px" }}
          title={`${jourCourt(p.jour)} · ${p.total} requête${p.total > 1 ? "s" : ""}`}
        />
      ))}
    </div>
  );
}

function fmt(n: number): string {
  return n.toLocaleString("fr-FR");
}

export default function ConsolePricingPage() {
  const { refresh } = useAuth();
  const [usage, setUsage] = useState<Charge<Dashboard | null>>({ state: "loading", data: null });
  const [plans, setPlans] = useState<Plan[]>([]);
  const [message, setMessage] = useState<{ type: "ok" | "err"; texte: string } | null>(null);

  // Forfait choisi : ouvre la fenêtre de paiement
  const [choix, setChoix] = useState<Plan | null>(null);
  // Paiement ouvert mais pas encore confirmé : affiche le bouton « J'ai payé ».
  const [attente, setAttente] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const finalisationLancee = useRef(false);

  const charger = useCallback(() => {
    getDashboard()
      .then((data) => setUsage({ state: "ok", data }))
      .catch(() => setUsage({ state: "error", data: null }));
  }, []);

  useEffect(() => {
    charger();
    getPlans()
      .then(setPlans)
      .catch(() => setPlans([]));
  }, [charger]);

  const d = usage.state === "ok" ? usage.data : null;
  const planCourant = d?.plan ?? null;

  // Forfait choisi sur la page publique des tarifs : on va droit à son paiement
  const planDemande = searchParams.get("plan");
  useEffect(() => {
    if (!planDemande || !planCourant || plans.length === 0) return;
    const p = plans.find((x) => x.code === planDemande);
    if (p && p.prixMensuel > 0 && p.code !== planCourant) setChoix(p);
    router.replace("/console/pricing");
  }, [planDemande, planCourant, plans, router]);

  /** Finalise le paiement en interrogeant le kernel ; met à jour le plan si confirmé. */
  const verifierPaiement = useCallback(async (): Promise<UpgradeResult["statut"] | null> => {
    try {
      const res = await finalizePlan();
      if (res.statut === "CONFIRME") {
        setAttente(false);
        sessionStorage.removeItem("bc_paiement_en_cours");
        setMessage({ type: "ok", texte: `Paiement confirmé : vous êtes maintenant en ${res.plan}.` });
        charger();
        void refresh();
      }
      return res.statut;
    } catch (e) {
      setMessage({
        type: "err",
        texte: e instanceof ApiError ? e.detail || e.title : "Impossible de vérifier le paiement.",
      });
      return null;
    }
  }, [charger, refresh]);

  // Retour depuis le paiement (callback ?payment=… ou drapeau de session) ⇒ finaliser en interrogeant
  // le kernel (polling, le mobile money peut traîner à valider).
  useEffect(() => {
    const retour =
      searchParams.get("payment") !== null ||
      (typeof window !== "undefined" && sessionStorage.getItem("bc_paiement_en_cours") !== null);
    if (!retour || finalisationLancee.current) return;
    finalisationLancee.current = true;

    let annule = false;
    let essais = 0;
    setMessage({ type: "ok", texte: "Vérification de votre paiement en cours…" });

    const terminer = () => sessionStorage.removeItem("bc_paiement_en_cours");

    async function boucle() {
      essais += 1;
      const statut = await verifierPaiement();
      if (annule) return;
      if (statut === "CONFIRME") {
        terminer();
        router.replace("/console/pricing");
        return;
      }
      if (statut === "EN_ATTENTE" && essais < 5) {
        setTimeout(boucle, 3000);
        return;
      }
      if (statut === "EN_ATTENTE") {
        setAttente(true);
        setMessage({
          type: "err",
          texte: "Paiement encore en attente. Validez sur votre téléphone puis cliquez « J'ai payé ».",
        });
      } else if (statut === "REFUSE") {
        terminer();
        setMessage({ type: "err", texte: "Le paiement n'a pas abouti." });
      } else {
        terminer(); // erreur de vérification : ne pas reboucler indéfiniment au prochain montage
      }
    }
    boucle();
    return () => {
      annule = true;
    };
  }, [searchParams, verifierPaiement, router]);

  /** Relance manuelle de la finalisation (bouton « J'ai payé »). */
  async function jAiPaye() {
    setMessage({ type: "ok", texte: "Vérification de votre paiement en cours…" });
    const statut = await verifierPaiement();
    if (statut === "EN_ATTENTE") {
      setMessage({ type: "err", texte: "Paiement encore en attente. Réessayez dans un instant." });
    } else if (statut === "REFUSE") {
      setAttente(false);
      setMessage({ type: "err", texte: "Le paiement n'a pas abouti." });
    }
  }

  return (
    <div className="animate-fade-up space-y-10 py-4">
      <div className="border-b border-line pb-6">
        <h1 className="text-2xl font-bold text-ink">Forfait et consommation</h1>
        <p className="mt-1 text-sm text-muted">
          Chaque requête de vos applications est comptée. Choisissez le forfait
          adapté à votre volume.
        </p>
      </div>

      {message && (
        <div
          className={cn(
            "flex flex-col gap-3 rounded-lg border-l-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
            message.type === "ok"
              ? "border-ok bg-ok/5 text-ink"
              : "border-danger bg-danger/5 text-danger"
          )}
        >
          <span>{message.texte}</span>
          {attente && (
            <Button variant="secondary" size="sm" onClick={jAiPaye} className="shrink-0">
              J&apos;ai payé
            </Button>
          )}
        </div>
      )}

      {/* Plan courant + jauge */}
      <div
        className={cn(
          "rounded-xl border p-6",
          d?.bloque ? "border-danger bg-danger/5" : "border-line bg-surface"
        )}
      >
        {usage.state === "loading" && <div className="text-sm text-muted">Chargement…</div>}
        {usage.state === "error" && (
          <div className="text-sm text-danger">Impossible de charger votre forfait.</div>
        )}
        {d && (
          <>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted">Forfait actuel</div>
                <div className="mt-1.5 text-2xl font-bold text-ink">{d.plan}</div>
              </div>
              <div className="text-right">
                {d.quotaMensuel < 0 ? (
                  <div className="text-xl font-bold text-ink">Illimité</div>
                ) : (
                  <>
                    <div className="text-xl font-bold text-ink">
                      {fmt(Math.max(0, d.requetesRestantes))} restantes
                    </div>
                    <div className="text-xs text-muted">
                      sur {fmt(d.quotaMensuel)} requêtes / mois
                    </div>
                  </>
                )}
              </div>
            </div>

            {d.quotaMensuel > 0 && (
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className={cn("h-full rounded-full", d.bloque ? "bg-danger" : "bg-ok")}
                  style={{ width: `${Math.min(100, (d.requetesCeMois / d.quotaMensuel) * 100)}%` }}
                />
              </div>
            )}
            <div className="mt-2 text-xs text-muted">
              {fmt(d.requetesCeMois)} requêtes consommées ce mois
              {d.bloque && (
                <span className="text-danger">
                  {" "}
                  · quota atteint, clés API bloquées (HTTP 402) — passez à un forfait supérieur.
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Consommation réelle (30 j) */}
      {d && (
        <div className="rounded-xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold text-ink">Votre consommation</h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-subtle p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted">Ce mois</div>
              <div className="mt-2 text-3xl font-bold text-ink">{fmt(d.requetesCeMois)}</div>
            </div>
            <div className="rounded-xl border border-line bg-subtle p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted">Aujourd&apos;hui</div>
              <div className="mt-2 text-3xl font-bold text-ink">
                {fmt(d.requetesAujourdhui)}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-subtle p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted">Taux d&apos;erreur</div>
              <div className="mt-2 text-3xl font-bold text-ink">
                {pourcent(d.tauxErreur)}
              </div>
            </div>
          </div>
          <div className="mt-6">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              30 derniers jours
            </div>
            {d.sparkline.length > 0 ? (
              <Sparkline points={d.sparkline} />
            ) : (
              <div className="py-4 text-sm text-muted">Aucune donnée.</div>
            )}
          </div>
        </div>
      )}

      {/* Répartition par entreprise / clé API (donut réel) + aperçu de la liste des requêtes */}
      {d && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-surface p-6">
            <h2 className="text-lg font-semibold text-ink">Opérations par application</h2>
            <p className="mt-1 text-sm text-muted">Ventes, réservations et autres opérations des 30 derniers jours, y compris celles reçues par BusinessBook.</p>
            <div className="mt-5">
              <DonutChart slices={d.topApplications.map((e) => ({ label: e.nom, value: e.total }))} unit="opérations" />
            </div>
          </div>

          <div className="flex flex-col rounded-xl border border-line bg-surface p-6">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-ink">Liste des requêtes</h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">par jour</span>
            </div>
            <p className="mt-1 text-sm text-muted">Nombre réel de requêtes comptabilisées, jour par jour.</p>
            <div className="mt-4 max-h-64 overflow-y-auto">
              {[...d.sparkline].filter((p) => p.total > 0).reverse().length === 0 ? (
                <div className="py-6 text-sm text-muted">Aucune requête sur la période.</div>
              ) : (
                <table className="w-full border-collapse text-sm">
                  <tbody>
                    {[...d.sparkline]
                      .filter((p) => p.total > 0)
                      .reverse()
                      .map((p) => (
                        <tr key={p.jour} className="border-b border-line last:border-0">
                          <td className="py-2.5 text-body">{jourCourt(p.jour)}</td>
                          <td className="py-2.5 text-right font-semibold text-ink">
                            {fmt(p.total)} <span className="text-xs font-normal text-muted">req</span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Catalogue des plans — « Changer le plan », tout en bas */}
      <div>
        <h2 className="text-lg font-semibold text-ink">Changer de forfait</h2>
        <p className="mt-1 text-sm text-muted">
          Vous payez par mobile money ou par carte, sur la page de l&apos;organisme de paiement. Le nouveau
          forfait s&apos;ouvre dès que le paiement est confirmé.
        </p>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {plans.map((p) => (
            <PlanCard
              key={p.code}
              plan={p}
              actuel={planCourant === p.code}
              onChoisir={() => { setMessage(null); setChoix(p); }}
            />
          ))}
        </div>
      </div>

      {choix && (
        <UpgradeModal planActuel={planCourant} choix={choix} onClose={() => setChoix(null)}
          onChanged={() => { charger(); void refresh(); }} />
      )}
    </div>
  );
}
