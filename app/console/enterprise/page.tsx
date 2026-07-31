"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Logo from "@/components/Logo";
import Field from "@/components/Field";
import { Button } from "@/components/Button";
import { Banner, LoadingBlock } from "@/components/Feedback";
import { useAuth } from "@/lib/auth-context";
import {
  ApiError,
  getEnterpriseStatus,
  selectEnterprise,
  provisionEnterprise,
  type EnterpriseStatus,
} from "@/lib/api";

/**
 * Thème « Entreprise » : un développeur travaille pour UNE SEULE entreprise (= une organisation kernel),
 * à l'intérieur de laquelle il crée ses applications. Cet écran fixe cette association :
 * - CHOIX_REQUIS : le développeur possède déjà des organisations kernel (créées avant ce thème) → il en
 *   choisit une, qui devient son entreprise pour toujours (modifiable ensuite depuis cet écran).
 * - NOM_REQUIS : aucune organisation existante → il nomme son entreprise, une organisation kernel neuve
 *   est provisionnée (actor → org → approbation → services → agence).
 * - DEFINIE : déjà fixée — cet écran n'est atteint dans ce cas que via « changer d'entreprise ».
 */
export default function EnterprisePage() {
  const router = useRouter();
  const params = useSearchParams();
  const { profil, refresh } = useAuth();
  const changement = params.get("change") === "1";

  const [statut, setStatut] = useState<EnterpriseStatus | null>(null);
  const [erreurChargement, setErreurChargement] = useState<string | null>(null);
  const [nom, setNom] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(() => {
    setErreurChargement(null);
    getEnterpriseStatus()
      .then(setStatut)
      .catch((e) => setErreurChargement(e instanceof ApiError ? e.detail || e.title : "Chargement impossible."));
  }, []);

  useEffect(charger, [charger]);

  async function apresSucces() {
    await refresh(); // recharge profil.entrepriseNom pour la navbar
    router.push("/console");
  }

  async function choisir(organizationId: string, nomOrg: string) {
    setBusy(organizationId);
    setErreur(null);
    try {
      await selectEnterprise(organizationId, nomOrg);
      await apresSucces();
    } catch (e) {
      setErreur(e instanceof ApiError ? e.detail || e.title : "Sélection impossible.");
      setBusy(null);
    }
  }

  async function creer() {
    const valeur = nom.trim();
    if (!valeur || busy) return;
    setBusy("creation");
    setErreur(null);
    try {
      await provisionEnterprise(valeur);
      await apresSucces();
    } catch (e) {
      setErreur(e instanceof ApiError ? e.detail || e.title : "Création impossible.");
      setBusy(null);
    }
  }

  const dejaDefinie = statut?.etat === "DEFINIE";

  return (
    <div className="grid min-h-screen place-items-center px-6 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        {erreurChargement && (
          <div className="mb-6"><Banner variant="error">{erreurChargement}</Banner></div>
        )}

        {!statut && !erreurChargement && (
          <div className="border border-line bg-white p-6"><LoadingBlock lines={3} /></div>
        )}

        {statut && (
          <div className="border border-line bg-white p-7">
            <div className="text-center">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-brand">
                {changement ? "Changer d'entreprise" : "Bienvenue sur Business Core"}
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-ink">
                {dejaDefinie && !changement
                  ? "Votre entreprise"
                  : "Pour quelle entreprise développez-vous ?"}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {dejaDefinie
                  ? "Vous pouvez la modifier ci-dessous — vos applications existantes ne sont pas affectées."
                  : "Vos applications (logiciels) seront créées au sein de cette entreprise."}
              </p>
            </div>

            {dejaDefinie && (
              <div className="mt-6 flex items-center justify-between gap-3 border border-line bg-subtle p-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Entreprise actuelle</div>
                  <div className="mt-0.5 font-display text-base font-semibold text-ink">{profil?.entrepriseNom ?? statut.nom}</div>
                </div>
                {!changement && (
                  <Button variant="secondary" size="sm" onClick={() => router.push("/console")}>
                    Continuer →
                  </Button>
                )}
              </div>
            )}

            {erreur && <div className="mt-5"><Banner variant="error">{erreur}</Banner></div>}

            {(!dejaDefinie || changement) && statut.options.length > 0 && (
              <div className="mt-6">
                <div className="mb-2 text-[12.5px] font-semibold text-ink">Choisir parmi vos entreprises existantes</div>
                <ul className="space-y-2">
                  {statut.options.map((o) => (
                    <li key={o.organizationId}>
                      <button
                        type="button"
                        onClick={() => void choisir(o.organizationId, o.nom)}
                        disabled={busy !== null}
                        className="flex w-full items-center justify-between gap-3 border border-line bg-white px-4 py-3 text-left text-sm transition-colors hover:border-brand hover:bg-tint disabled:opacity-50"
                      >
                        <span>
                          <span className="block font-medium text-ink">{o.nom}</span>
                          <span className="block font-mono text-[11px] text-muted">{o.code}</span>
                        </span>
                        <span className="text-[12px] font-medium text-brand">
                          {busy === o.organizationId ? "…" : "Choisir →"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(!dejaDefinie || changement) && (
              <div className="mt-6 border-t border-line pt-6">
                <div className="mb-2 text-[12.5px] font-semibold text-ink">
                  {statut.options.length > 0 ? "…ou créer une nouvelle entreprise" : "Nom de votre entreprise"}
                </div>
                <Field
                  label=""
                  id="entreprise-nom"
                  placeholder="ex. Techfast Technologies"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                />
                <Button
                  className="mt-3 w-full"
                  onClick={() => void creer()}
                  disabled={!nom.trim() || busy !== null}
                >
                  {busy === "creation" ? "Création en cours…" : "Créer mon entreprise"}
                </Button>
                <p className="mt-2 text-[11.5px] text-muted">
                  Une organisation est créée côté plateforme pour cette entreprise — cela peut prendre
                  quelques secondes.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
