"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
 * - DEFINIE : déjà fixée ; on arrive ici depuis le nom de l'entreprise en haut du menu, pour en changer.
 */
export default function EnterprisePage() {
  const router = useRouter();
  const pathname = usePathname();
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
    getEnterpriseStatus(changement)
      .then(setStatut)
      .catch((e) => setErreurChargement(e instanceof ApiError ? e.detail || e.title : "Chargement impossible."));
  }, [changement]);

  useEffect(charger, [charger]);

  async function apresSucces() {
    await refresh(); // recharge profil.entrepriseNom pour la navbar
    router.push("/console");
  }

  async function choisir(organizationId: string) {
    setBusy(organizationId);
    setErreur(null);
    try {
      await selectEnterprise(organizationId);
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
          <div className="rounded-xl border border-line bg-surface p-6"><LoadingBlock lines={3} /></div>
        )}

        {statut && (
          <div className="rounded-xl border border-line bg-surface p-7">
            <div className="text-center">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-brand">
                Espace développeur
              </div>
              <h1 className="mt-2 text-2xl font-bold text-ink">
                {dejaDefinie && !changement
                  ? "Votre entreprise de développement"
                  : "Pour quelle entreprise développez-vous ?"}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {dejaDefinie
                  ? "Vos applications y sont créées. En changer n'affecte pas celles qui existent déjà."
                  : "Vos applications (logiciels) seront créées au sein de cette entreprise."}
              </p>
            </div>

            {dejaDefinie && (
              <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-line bg-subtle p-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Entreprise actuelle</div>
                  <div className="mt-0.5 text-base font-semibold text-ink">{profil?.entrepriseNom ?? statut.nom}</div>
                </div>
              </div>
            )}

            {dejaDefinie && (
              <div className="mt-4 flex flex-wrap gap-3">
                <Button onClick={() => router.push("/console")}>Retour à la console</Button>
                {!changement && (
                  <Button variant="secondary" onClick={() => router.push(`${pathname}?change=1`)}>Changer d&apos;entreprise</Button>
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
                        onClick={() => void choisir(o.organizationId)}
                        disabled={busy !== null}
                        className="flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm transition-colors hover:border-brand hover:bg-tint disabled:opacity-50"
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
                  label="Nom de l'entreprise"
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
