"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getPlans, upgradePlan, ApiError, type Plan, type ModePaiement } from "@/lib/api";
import { Button } from "@/components/Button";
import PlanCard from "@/components/PlanCard";
import { IconCheck, IconClose } from "@/components/icons";
import { cn } from "@/lib/cn";

/** Numéro mobile money camerounais : 9 chiffres commençant par 6 (Orange/MTN). */
const NUMERO_MOBILE_MONEY = /^6\d{8}$/;

function fmt(n: number): string {
  return n.toLocaleString("fr-FR");
}

/**
 * Fenêtre "Changer de plan" — VRAIE modal plein écran, rendue via portail directement sur
 * `document.body` (échappe à tout ancêtre à overflow/transform contraint, garantit une couverture
 * intégrale de l'application — sidebar et navbar incluses — quel que soit l'endroit d'où elle est
 * ouverte). Le défilement de la page derrière est verrouillé tant qu'elle est ouverte.
 *
 * Mêmes appels réels que /console/pricing (GET /v1/plans, POST /v1/plan/upgrade), juste présentés en
 * survol plutôt qu'en page dédiée. Deux étapes : (1) choisir un plan réel, (2) choisir le mode de
 * règlement et confirmer. Le paiement est RÉEL : la passerelle accepte le mobile money et la carte
 * bancaire. Aucun formulaire de carte n'est affiché ici — les coordonnées bancaires sont saisies sur
 * la page sécurisée de l'organisme de paiement, jamais sur nos serveurs.
 */
export default function UpgradeModal({
  planActuel,
  choix = null,
  onClose,
  onChanged,
}: {
  planActuel: string | null;
  /** Forfait déjà choisi : la fenêtre s'ouvre sur son paiement. */
  choix?: Plan | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selection, setSelection] = useState<Plan | null>(choix);
  const [numero, setNumero] = useState("");
  const [numeroErr, setNumeroErr] = useState<string | null>(null);
  const [mode, setMode] = useState<ModePaiement>("MOBILE_MONEY");
  const [enCours, setEnCours] = useState(false);
  const [resultat, setResultat] = useState<{ type: "ok" | "err"; texte: string } | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Un frame avant de passer visible=true pour laisser le navigateur peindre l'état initial
    // (opacité 0 / échelle réduite), sinon la transition d'entrée ne joue pas.
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    getPlans()
      .then(setPlans)
      .catch(() => setPlans([]))
      .finally(() => setLoading(false));
  }, []);

  function fermer() {
    setVisible(false);
    window.setTimeout(onClose, 220);
  }

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") fermer();
    }
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function confirmer() {
    if (!selection) return;
    const tel = numero.trim();
    // Le numéro n'est exigé qu'en mobile money : par carte, la saisie se fait chez la passerelle.
    if (mode === "MOBILE_MONEY" && !NUMERO_MOBILE_MONEY.test(tel)) {
      setNumeroErr("Numéro invalide : 9 chiffres commençant par 6 (ex. 692162333).");
      return;
    }
    setEnCours(true);
    setResultat(null);
    setNumeroErr(null);
    try {
      const res = await upgradePlan(selection.code, mode === "MOBILE_MONEY" ? tel : null, mode);
      if (res.statut === "EN_ATTENTE" && res.urlPaiement) {
        // Redirige vers le paiement MyCoolPay ; au retour, /console/pricing finalise (drapeau de session).
        sessionStorage.setItem("bc_paiement_en_cours", "1");
        window.location.href = res.urlPaiement;
        return;
      }
      if (res.statut === "CONFIRME") {
        setResultat({ type: "ok", texte: `Plan activé : vous êtes maintenant en ${res.plan}.` });
        onChanged();
        window.setTimeout(fermer, 900);
      } else {
        setResultat({ type: "err", texte: "Le paiement n'a pas abouti. Réessayez." });
      }
    } catch (e) {
      setResultat({
        type: "err",
        texte: e instanceof ApiError ? e.detail || e.title : "Changement de plan impossible.",
      });
    } finally {
      setEnCours(false);
    }
  }

  const modal = (
    <div
      className={cn(
        "fixed inset-0 z-[200] grid place-items-center bg-night/50 p-4 transition-opacity duration-200 ease-out",
        visible ? "opacity-100" : "opacity-0"
      )}
      onClick={fermer}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-forfait"
        className={cn(
          "max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto border border-line bg-surface p-6 transition-all duration-220 ease-out md:p-8",
          visible ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-[0.97] opacity-0"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-brand">Facturation</div>
            <h2 id="titre-forfait" className="mt-1.5 text-2xl font-bold text-ink">
              {selection ? "Confirmer le changement" : "Choisir un plan"}
            </h2>
          </div>
          <button
            onClick={fermer}
            className="grid h-9 w-9 flex-none place-items-center text-muted transition-colors hover:bg-subtle hover:text-ink"
            aria-label="Fermer"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        {resultat && (
          <div
            className={cn(
              "mt-5 border-l-2 px-4 py-3 text-sm",
              resultat.type === "ok" ? "border-ok bg-ok-tint text-ink" : "border-danger bg-danger/5 text-danger"
            )}
          >
            {resultat.texte}
          </div>
        )}

        {/* Étape 1 — grille des plans réels */}
        {!selection && (
          <div className="mt-6">
            {loading && <div className="text-sm text-muted">Chargement des plans…</div>}
            {/* Même carte que la page « Tarifs & Consommation » (composant partagé) : prix mis en
                avant et avantages à coches vertes, identiques dans les deux écrans. */}
            {!loading && (
              <div className="grid gap-4 md:grid-cols-3">
                {plans.map((p) => (
                  <PlanCard
                    key={p.code}
                    plan={p}
                    actuel={planActuel === p.code}
                    compact
                    onChoisir={() => setSelection(p)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Étape 2 — confirmation honnête (pas de faux formulaire de carte) */}
        {selection && (
          <div className="mt-6">
            <div className="rounded-xl border border-line bg-subtle p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted">Nouveau plan</div>
                  <div className="mt-1 text-xl font-bold text-ink">{selection.code}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-ink">
                    {selection.illimite ? "Illimité" : `${fmt(selection.quotaMensuel)} req/mois`}
                  </div>
                  <div className="text-xs text-muted">
                    {selection.prixMensuel > 0 ? `${fmt(selection.prixMensuel)} ${selection.devise}/mois` : "Gratuit"}
                  </div>
                </div>
              </div>
              <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm text-body">
                <li className="flex items-center gap-2">
                  <IconCheck className="h-4 w-4 text-ok" /> Quota débloqué dès que le paiement est confirmé
                </li>
                <li className="flex items-center gap-2">
                  <IconCheck className="h-4 w-4 text-ok" /> Vos clés d&apos;API existantes restent inchangées
                </li>
              </ul>
              {/* Choix du mode de règlement : la passerelle accepte le mobile money et la carte. */}
              <div className="mt-4 border-t border-line pt-4">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted">
                  Mode de paiement
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "MOBILE_MONEY", titre: "Mobile Money", detail: "Orange / MTN Money" },
                      { id: "CARD", titre: "Carte bancaire", detail: "Visa / Mastercard" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMode(m.id);
                        setNumeroErr(null);
                      }}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left transition-colors",
                        mode === m.id
                          ? "border-brand bg-tint"
                          : "border-line bg-surface hover:border-brand/50"
                      )}
                    >
                      <span className="block text-[13px] font-semibold text-ink">{m.titre}</span>
                      <span className="block text-[11.5px] text-muted">{m.detail}</span>
                    </button>
                  ))}
                </div>

                {mode === "MOBILE_MONEY" ? (
                  <div className="mt-4">
                    <label htmlFor="numero-payeur" className="block text-xs font-semibold uppercase tracking-wider text-muted">
                      Numéro mobile money
                    </label>
                    <input
                      id="numero-payeur"
                      type="tel"
                      inputMode="numeric"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value.replace(/\D/g, "").slice(0, 9))}
                      placeholder="692162333"
                      className="mt-1.5 w-full border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand"
                    />
                    {numeroErr && <div className="mt-2 text-xs text-danger">{numeroErr}</div>}
                  </div>
                ) : (
                  <p className="mt-4 text-xs leading-relaxed text-muted">
                    Vos coordonnées bancaires sont saisies sur la page sécurisée de l&apos;organisme de
                    paiement. Elles ne transitent jamais par Business Core.
                  </p>
                )}

                <p className="mt-2 text-xs text-muted">
                  Vous serez redirigé vers la page de paiement, puis ramené ici pour activer votre plan.
                </p>
              </div>
            </div>

            <div className="mt-5 flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => (choix ? fermer() : setSelection(null))} disabled={enCours}>
                Retour
              </Button>
              <Button className="flex-1" onClick={confirmer} disabled={enCours}>
                {enCours ? "Ouverture…" : `Payer ${selection.prixMensuel > 0 ? `${fmt(selection.prixMensuel)} ${selection.devise}` : ""}`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modal, document.body);
}
