"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Field from "@/components/Field";
import { Button } from "@/components/Button";
import { Banner, EmptyState, LoadingBlock } from "@/components/Feedback";
import { useAuth } from "@/lib/auth-context";
import {
  ApiError,
  createApplication,
  updateContract,
  updateProfile,
  listBusinessTypes,
  listBusinessTypeVersions,
  type BusinessType,
  type BusinessTypeVersion,
} from "@/lib/api";

/** URL optionnelle mais, si renseignée, elle doit être une URL http(s) valide. */
function urlValide(v: string): boolean {
  if (!v.trim()) return true;
  try {
    const u = new URL(v.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function ChampUrl({
  label,
  aide,
  value,
  onChange,
  invalide,
}: {
  label: string;
  aide: string;
  value: string;
  onChange: (v: string) => void;
  invalide: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-medium text-ink">{label}</span>
      <span className="mb-1.5 block text-[12px] text-muted">{aide}</span>
      <input
        type="url"
        inputMode="url"
        placeholder="https://mon-app.example.com/…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 w-full border bg-white px-3 text-sm outline-none focus:border-brand ${invalide ? "border-danger" : "border-line"}`}
      />
      {invalide && <span className="mt-1 block text-[12px] text-danger">URL invalide (attendu : http(s)://…).</span>}
    </label>
  );
}

export default function NouvelleApplicationPage() {
  const router = useRouter();
  const { profil } = useAuth();

  const [types, setTypes] = useState<BusinessType[] | null>(null);
  const [versions, setVersions] = useState<BusinessTypeVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Infos générales
  const [typeId, setTypeId] = useState("");
  const [versionNumber, setVersionNumber] = useState("");
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  // Contrat (URLs)
  const [callbackUrl, setCallbackUrl] = useState("");
  const [successUrl, setSuccessUrl] = useState("");
  const [errorUrl, setErrorUrl] = useState("");
  const [cancelUrl, setCancelUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    listBusinessTypes()
      .then(setTypes)
      .catch((e) => setLoadError(e instanceof ApiError ? e.detail || e.title : "Chargement des types impossible."));
  }, []);

  const typesPublies = (types ?? []).filter((t) => t.statut === "PUBLIE");
  const versionsPubliees = versions.filter((v) => v.immuable || v.publieeLe);

  useEffect(() => {
    if (!typeId) {
      setVersions([]);
      setVersionNumber("");
      return;
    }
    setLoadingVersions(true);
    listBusinessTypeVersions(typeId)
      .then((data) => {
        setVersions(data);
        const pub = data.filter((v) => v.immuable || v.publieeLe);
        setVersionNumber(pub.length > 0 ? String(pub[0].numero) : "");
      })
      .catch(() => {
        setVersions([]);
        setVersionNumber("");
      })
      .finally(() => setLoadingVersions(false));
  }, [typeId]);

  const urls = { callbackUrl, successUrl, errorUrl, cancelUrl };
  const urlsInvalides = Object.values(urls).some((u) => !urlValide(u));
  const pretARemplir = Boolean(typeId && versionNumber && nom.trim()) && !urlsInvalides;

  const manque = [
    !typeId && "le type métier",
    typeId && !versionNumber && "une version publiée",
    !nom.trim() && "le nom",
    urlsInvalides && "des URLs valides",
  ].filter(Boolean);

  const nettoyer = useCallback((v: string) => (v.trim() ? v.trim() : null), []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pretARemplir || submitting) return;
    setSubmitting(true);
    setErreur(null);
    try {
      // 1) Créer l'application, au sein de l'entreprise du développeur (une seule organisation kernel).
      const app = await createApplication({
        typeId,
        versionNumber: parseInt(versionNumber, 10),
        nom: nom.trim(),
      });
      // 2) Poser le contrat technique (URLs) — le prof veut ces URLs dès la création.
      await updateContract(app.id, {
        callbackUrl: nettoyer(callbackUrl),
        successUrl: nettoyer(successUrl),
        errorUrl: nettoyer(errorUrl),
        cancelUrl: nettoyer(cancelUrl),
      });
      // 3) Description → profil (si renseignée).
      if (description.trim()) {
        await updateProfile(app.id, { description: description.trim() });
      }
      router.push(`/console/applications/${app.id}`);
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Création impossible.");
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-fade-up max-w-2xl">
      <Link href="/console/applications" className="text-sm text-muted hover:text-ink">← Applications</Link>

      <div className="mt-4 border-b border-line pb-6">
        <div className="text-[12px] font-semibold uppercase tracking-wider text-brand">Portail développeur</div>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">Nouvelle application</h1>
        <p className="mt-1 text-sm text-muted">
          Renseignez ici toute la configuration initiale. Les URLs forment le <strong>contrat</strong> entre
          votre application et l&apos;API — vous pourrez les ajuster ensuite dans la fiche.
        </p>
      </div>

      {profil?.entrepriseNom && (
        <div className="mt-6">
          <Banner variant="info">
            Cette application sera créée au sein de votre entreprise <strong>{profil.entrepriseNom}</strong>.
          </Banner>
        </div>
      )}

      {loadError && <div className="mt-6"><Banner variant="error">{loadError}</Banner></div>}

      {!profil?.owner && (
        <div className="mt-6">
          <Banner variant="info">
            Pour créer une application, vous devez être <strong>OWNER</strong> de votre tenant.
          </Banner>
        </div>
      )}

      {profil?.owner && types !== null && typesPublies.length === 0 && (
        <div className="mt-6">
          <EmptyState
            title="Aucun type métier publié"
            description="Créez un type métier, publiez-le et publiez sa version — vous pourrez ensuite créer une application dessus."
            actionHref="/console/business-types"
            actionLabel="Gérer les types métier →"
          />
        </div>
      )}

      {profil?.owner && typesPublies.length > 0 && (
        <form onSubmit={(e) => void onSubmit(e)} className="mt-8 space-y-8">
          {/* Section 1 — Infos générales */}
          <fieldset className="space-y-4 border border-line bg-white p-5">
            <legend className="px-1 font-display text-sm font-semibold text-ink">Informations générales</legend>

            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-ink">Type métier</span>
              <span className="mb-1.5 block text-[12px] text-muted">Le modèle (offres, rôles, règles) que l&apos;application suivra.</span>
              <select
                value={typeId}
                onChange={(e) => setTypeId(e.target.value)}
                required
                className="h-11 w-full border border-line bg-white px-3 text-sm outline-none focus:border-brand"
              >
                <option value="">Sélectionner un type publié…</option>
                {typesPublies.map((t) => (
                  <option key={t.id} value={t.id}>{t.code} — {t.nom}</option>
                ))}
              </select>
            </label>

            {typeId && versionsPubliees.length > 1 && (
              <label className="block">
                <span className="mb-1 block text-[13px] font-medium text-ink">Version</span>
                <span className="mb-1.5 block text-[12px] text-muted">Chaque version publiée est figée (immuable).</span>
                <select
                  value={versionNumber}
                  onChange={(e) => setVersionNumber(e.target.value)}
                  required
                  disabled={loadingVersions}
                  className="h-11 w-full border border-line bg-white px-3 text-sm outline-none focus:border-brand disabled:bg-subtle"
                >
                  {versionsPubliees.map((v) => (
                    <option key={v.id} value={v.numero}>v{v.numero}{v.libelle ? ` — ${v.libelle}` : ""}</option>
                  ))}
                </select>
              </label>
            )}

            {typeId && !loadingVersions && versionsPubliees.length === 0 && (
              <Banner variant="info">
                Ce type n&apos;a aucune version <strong>publiée</strong> — publiez-en une avant de créer une application.
              </Banner>
            )}

            <Field
              label="Nom de l'application"
              id="nom-app"
              placeholder="ex. Pharmacie Centrale"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              required
            />

            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-ink">Description (optionnel)</span>
              <span className="mb-1.5 block text-[12px] text-muted">À quoi sert cette application ? Affichée dans son profil.</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Vente de médicaments avec ordonnance…"
                className="w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand"
              />
            </label>
          </fieldset>

          {/* Section 2 — Configuration API (contrat) */}
          <fieldset className="space-y-4 border border-line bg-white p-5">
            <legend className="px-1 font-display text-sm font-semibold text-ink">Configuration API (contrat)</legend>
            <p className="text-[12px] leading-relaxed text-muted">
              Ces URLs font partie du <strong>contrat</strong> : Business Core y renvoie votre application selon
              l&apos;issue d&apos;un paiement ou d&apos;une opération. Toutes sont optionnelles et modifiables plus tard.
            </p>
            <ChampUrl label="URL de callback" aide="Webhook serveur-à-serveur notifié des événements." value={callbackUrl} onChange={setCallbackUrl} invalide={!urlValide(callbackUrl)} />
            <ChampUrl label="URL de succès" aide="Redirection après une opération réussie." value={successUrl} onChange={setSuccessUrl} invalide={!urlValide(successUrl)} />
            <ChampUrl label="URL d'erreur" aide="Redirection en cas d'échec." value={errorUrl} onChange={setErrorUrl} invalide={!urlValide(errorUrl)} />
            <ChampUrl label="URL d'annulation" aide="Redirection si l'utilisateur annule." value={cancelUrl} onChange={setCancelUrl} invalide={!urlValide(cancelUrl)} />
          </fieldset>

          {erreur && <Banner variant="error">{erreur}</Banner>}

          {!submitting && manque.length > 0 && (
            <p className="text-[12.5px] text-muted">Pour créer l&apos;application, il manque : {manque.join(", ")}.</p>
          )}

          <div className="flex gap-3">
            <Button type="submit" disabled={submitting || !pretARemplir}>
              {submitting ? "Création…" : "Créer l'application"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.push("/console/applications")} disabled={submitting}>
              Annuler
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
