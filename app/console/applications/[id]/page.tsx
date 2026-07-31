"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  getApplication,
  renameApplication,
  archiveApplication,
  approveApplication,
  changeLifecycle,
  getContract,
  updateContract,
  getProfile,
  updateProfile,
  getBusinessApiKey,
  createBusinessApiKey,
  renameBusinessApiKey,
  revokeBusinessApiKey,
  listRoles,
  listActeurs,
  rattacherActeur,
  modifierRoleActeur,
  detacherActeur,
  listRulesForBusiness,
  createRuleForBusiness,
  updateRuleForBusiness,
  deleteRuleForBusiness,
  listConfigParams,
  listBusinessConfigParams,
  overrideBusinessConfigParam,
  listOperations,
  listTransactions,
  API_BASE,
  ApiError,
  type Application,
  type CycleVie,
  type Contract,
  type Profile,
  type Environnement,
  type BusinessApiKey,
  type BusinessApiKeyCreated,
  type RoleMetier,
  type ActeurMetier,
  type RegleMetier,
  type ConfigParam,
  type DefinitionOperation,
  type Transaction,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/Button";
import Field from "@/components/Field";
import { Banner, EmptyState, LoadingBlock } from "@/components/Feedback";
import RegleEditor from "@/components/RegleEditor";
import Tabs, { type TabItem } from "@/components/Tabs";
import { IconCopy, IconCheck, IconEye, IconEyeOff } from "@/components/icons";
import { cn } from "@/lib/cn";

type Charge<T> = { state: "loading" | "error" | "ok"; data: T };

function StatutBadge({ value }: { value: string }) {
  const actif = value === "ACTIVE";
  const style = actif
    ? "text-ok-strong border-ok/60 bg-ok-tint"
    : value === "FERMEE"
      ? "text-muted border-line bg-subtle"
      : "text-brand border-brand/40 bg-brand/5";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", style)}>
      {actif && <span className="h-1.5 w-1.5 rounded-full bg-ok" />}
      {value}
    </span>
  );
}

function CopyBtn({ value }: { value: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(value).then(() => { setCopie(true); setTimeout(() => setCopie(false), 1400); })}
      className="flex-none text-xs font-medium text-brand hover:underline"
    >
      {copie ? "Copié !" : "Copier"}
    </button>
  );
}

export default function ApplicationDetailPage() {
  return (
    <Suspense fallback={<LoadingBlock lines={3} />}>
      <ApplicationDetail />
    </Suspense>
  );
}

function ApplicationDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const [app, setApp] = useState<Charge<Application | null>>({ state: "loading", data: null });
  const [action, setAction] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; texte: string } | null>(null);
  const [renommer, setRenommer] = useState(false);
  const [nouveauNom, setNouveauNom] = useState("");

  const charger = useCallback(() => {
    getApplication(id)
      .then((data) => setApp({ state: "ok", data }))
      .catch(() => setApp({ state: "error", data: null }));
  }, [id]);

  useEffect(charger, [charger]);

  async function faire(promesse: Promise<unknown>, ok: string) {
    setAction(true);
    setMessage(null);
    try {
      await promesse;
      setMessage({ type: "ok", texte: ok });
      charger();
    } catch (e) {
      setMessage({ type: "err", texte: e instanceof ApiError ? e.detail || e.title : "Action impossible." });
    } finally {
      setAction(false);
    }
  }

  async function onArchiver() {
    if (!window.confirm("Archiver définitivement cette application ?")) return;
    setAction(true);
    try {
      await archiveApplication(id);
      router.push("/console/applications");
    } catch (e) {
      setMessage({ type: "err", texte: e instanceof ApiError ? e.detail || e.title : "Archivage impossible." });
      setAction(false);
    }
  }

  if (app.state === "loading") return <LoadingBlock lines={3} />;
  if (app.state === "error" || !app.data) {
    return (
      <div className="animate-fade-up">
        <Link href="/console/applications" className="text-sm text-muted hover:text-ink">← Applications</Link>
        <div className="mt-6"><Banner variant="error">Application introuvable.</Banner></div>
      </div>
    );
  }

  const a = app.data;

  const tabs: TabItem[] = [
    { id: "apercu", label: "Vue d'ensemble", content: <VueEnsembleTab app={a} /> },
    { id: "config-api", label: "Configuration API", content: <ContratTab appId={id} /> },
    { id: "cles", label: "Clés API", content: <ClesApiTab appId={id} appNom={a.nom} /> },
    { id: "profil", label: "Profil", content: <ProfilTab appId={id} /> },
    { id: "acteurs", label: "Acteurs", content: <ActeursSection businessId={id} typeId={a.typeId} numero={a.versionNumber} /> },
    { id: "regles", label: "Règles", content: <ReglesLocalesSection businessId={id} /> },
    { id: "parametres", label: "Paramètres", content: <ConfigEntrepriseSection businessId={id} typeId={a.typeId} numero={a.versionNumber} /> },
    { id: "operations", label: "Opérations", content: <OperationsReadOnlySection businessId={id} /> },
    { id: "activite", label: "Activité", content: <TransactionsSection businessId={id} /> },
  ];

  return (
    <div className="animate-fade-up">
      <Link href="/console/applications" className="text-sm text-muted hover:text-ink">← Applications</Link>

      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <div className="text-[12px] font-semibold uppercase tracking-wider text-brand">Application</div>
          {renommer ? (
            <div className="mt-2 flex items-center gap-2">
              <input
                autoFocus
                value={nouveauNom}
                onChange={(e) => setNouveauNom(e.target.value)}
                className="h-10 w-64 border border-line bg-white px-3 font-display text-lg font-bold text-ink outline-none focus:border-brand"
              />
              <Button size="sm" disabled={action || !nouveauNom.trim()}
                onClick={() => faire(renameApplication(id, nouveauNom.trim()), "Application renommée.").then(() => setRenommer(false))}>
                Enregistrer
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setRenommer(false)}>Annuler</Button>
            </div>
          ) : (
            <h1 className="mt-2 flex items-center gap-2 font-display text-2xl font-bold text-ink">
              {a.nom}
              <button onClick={() => { setNouveauNom(a.nom); setRenommer(true); }} className="text-xs font-medium text-muted hover:text-brand">
                Renommer
              </button>
            </h1>
          )}
          <div className="mt-2 flex items-center gap-2.5">
            <code className="font-mono text-[13px] text-muted">v{a.versionNumber} · {a.id.slice(0, 8)}…</code>
            <StatutBadge value={a.cycleVie} />
          </div>
        </div>
        <div className="flex flex-none flex-wrap gap-2">
          {a.cycleVie === "ACTIVE" && (
            <Button variant="secondary" size="sm" onClick={() => faire(changeLifecycle(id, "SUSPENDUE" as CycleVie), "Application suspendue.")} disabled={action}>Suspendre</Button>
          )}
          {a.cycleVie === "SUSPENDUE" && (
            <Button variant="secondary" size="sm" onClick={() => faire(changeLifecycle(id, "ACTIVE" as CycleVie), "Application réactivée.")} disabled={action}>Réactiver</Button>
          )}
          {a.cycleVie !== "FERMEE" && (
            <Button variant="secondary" size="sm" onClick={() => faire(changeLifecycle(id, "FERMEE" as CycleVie), "Application fermée.")} disabled={action}>Fermer</Button>
          )}
          {a.cycleVie === "FERMEE" && (
            <Button variant="secondary" size="sm" onClick={() => faire(changeLifecycle(id, "ACTIVE" as CycleVie), "Application rouverte.")} disabled={action}>Rouvrir</Button>
          )}
          <Button variant="danger" size="sm" onClick={onArchiver} disabled={action}>Archiver</Button>
        </div>
      </div>

      {message && (
        <div className={cn("mt-5 rounded-lg border-l-2 px-4 py-3 text-sm", message.type === "ok" ? "border-ok bg-ok/5 text-ink" : "border-danger bg-danger/5 text-danger")}>
          {message.texte}
        </div>
      )}

      <div className="mt-6">
        <Tabs items={tabs} />
      </div>
    </div>
  );
}

/* ─────────────────────────── Vue d'ensemble ─────────────────────────── */

function InfoLigne({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="text-sm text-ink">{children}</span>
    </div>
  );
}

function VueEnsembleTab({ app }: { app: Application }) {
  const { profil } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [approbation, setApprobation] = useState<{ type: "ok" | "err"; texte: string } | null>(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    getProfile(app.id).then(setProfile).catch(() => setProfile(null));
  }, [app.id]);

  async function approuver() {
    setEnCours(true);
    setApprobation(null);
    try {
      await approveApplication(app.id);
      setApprobation({ type: "ok", texte: "Organisation approuvée." });
    } catch (e) {
      setApprobation({ type: "err", texte: e instanceof ApiError ? e.detail || e.title : "Approbation impossible." });
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border border-line bg-white p-5">
        <h3 className="font-display text-sm font-semibold text-ink">Informations générales</h3>
        <div className="mt-2">
          <InfoLigne label="Nom">{app.nom}</InfoLigne>
          <InfoLigne label="Description">{profile?.description || <span className="text-muted">—</span>}</InfoLigne>
          <InfoLigne label="Type métier">
            <code className="font-mono">{app.typeId.slice(0, 8)}… · v{app.versionNumber}</code>
          </InfoLigne>
          <InfoLigne label="Organisation">
            {app.organizationId ? <code className="font-mono">{app.organizationId}</code> : <span className="text-muted">Provisionnée automatiquement</span>}
          </InfoLigne>
          <InfoLigne label="Responsable">{profil?.email || <span className="text-muted">—</span>}</InfoLigne>
          <InfoLigne label="Statut"><StatutBadge value={app.cycleVie} /></InfoLigne>
        </div>
      </div>

      <div className="border border-line bg-white p-5">
        <h3 className="font-display text-sm font-semibold text-ink">Activation de l&apos;application</h3>
        <p className="mt-1 text-[13px] text-muted">
          Une application doit être activée avant de pouvoir exécuter des opérations. Si celle-ci est
          encore en attente, validez-la ici. Sans effet si elle est déjà active.
        </p>
        {approbation && (
          <div className={cn("mt-3 border-l-2 px-3 py-2 text-sm", approbation.type === "ok" ? "border-ok bg-ok/5 text-ink" : "border-danger bg-danger/5 text-danger")}>
            {approbation.texte}
          </div>
        )}
        <Button size="sm" variant="secondary" className="mt-3" onClick={approuver} disabled={enCours}>
          {enCours ? "…" : "Approuver l'organisation"}
        </Button>
      </div>
    </div>
  );
}

/* ─────────────────────────── Configuration API (contrat) ─────────────────────────── */

function ContratTab({ appId }: { appId: string }) {
  const [contrat, setContrat] = useState<Charge<Contract | null>>({ state: "loading", data: null });
  const [callbackUrl, setCallbackUrl] = useState("");
  const [successUrl, setSuccessUrl] = useState("");
  const [errorUrl, setErrorUrl] = useState("");
  const [cancelUrl, setCancelUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; texte: string } | null>(null);

  const charger = useCallback(() => {
    getContract(appId)
      .then((c) => {
        setContrat({ state: "ok", data: c });
        setCallbackUrl(c.callbackUrl ?? "");
        setSuccessUrl(c.successUrl ?? "");
        setErrorUrl(c.errorUrl ?? "");
        setCancelUrl(c.cancelUrl ?? "");
      })
      .catch(() => setContrat({ state: "error", data: null }));
  }, [appId]);

  useEffect(charger, [charger]);

  function valide(v: string): boolean {
    if (!v.trim()) return true;
    try { const u = new URL(v.trim()); return u.protocol === "http:" || u.protocol === "https:"; } catch { return false; }
  }
  const invalide = [callbackUrl, successUrl, errorUrl, cancelUrl].some((u) => !valide(u));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (invalide || submitting) return;
    setSubmitting(true);
    setMessage(null);
    const net = (v: string) => (v.trim() ? v.trim() : null);
    try {
      const c = await updateContract(appId, { callbackUrl: net(callbackUrl), successUrl: net(successUrl), errorUrl: net(errorUrl), cancelUrl: net(cancelUrl) });
      setContrat({ state: "ok", data: c });
      setMessage({ type: "ok", texte: "Contrat mis à jour." });
    } catch (err) {
      setMessage({ type: "err", texte: err instanceof ApiError ? err.detail || err.title : "Mise à jour impossible." });
    } finally {
      setSubmitting(false);
    }
  }

  if (contrat.state === "loading") return <LoadingBlock lines={2} />;
  if (contrat.state === "error" || !contrat.data) return <Banner variant="error">Contrat introuvable.</Banner>;

  const champs: [string, string, string, (v: string) => void][] = [
    ["URL de callback", "Webhook serveur-à-serveur notifié des événements.", callbackUrl, setCallbackUrl],
    ["URL de succès", "Redirection après une opération réussie.", successUrl, setSuccessUrl],
    ["URL d'erreur", "Redirection en cas d'échec.", errorUrl, setErrorUrl],
    ["URL d'annulation", "Redirection si l'utilisateur annule.", cancelUrl, setCancelUrl],
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border border-line bg-white p-5">
        <h3 className="font-display text-sm font-semibold text-ink">Clé publique</h3>
        <p className="mt-1 text-[13px] text-muted">Identifiant public exposable à votre front terminal — non secret.</p>
        <div className="mt-3 flex items-center justify-between gap-2 border border-line bg-subtle p-2.5">
          <code className="truncate font-mono text-sm text-ink select-all">{contrat.data.clePublique}</code>
          <CopyBtn value={contrat.data.clePublique} />
        </div>
      </div>

      <form onSubmit={(e) => void onSubmit(e)} className="border border-line bg-white p-5">
        <h3 className="font-display text-sm font-semibold text-ink">URLs du contrat</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Ce sont les paramètres réels avec lesquels votre application communique avec l&apos;API. Une URL vidée est effacée.
        </p>
        <div className="mt-4 space-y-4">
          {champs.map(([label, aide, value, setter]) => (
            <label key={label} className="block">
              <span className="mb-1 block text-[13px] font-medium text-ink">{label}</span>
              <span className="mb-1.5 block text-[12px] text-muted">{aide}</span>
              <input
                type="url"
                value={value}
                onChange={(e) => setter(e.target.value)}
                placeholder="https://mon-app.example.com/…"
                className={`h-11 w-full border bg-white px-3 text-sm outline-none focus:border-brand ${!valide(value) ? "border-danger" : "border-line"}`}
              />
              {!valide(value) && <span className="mt-1 block text-[12px] text-danger">URL invalide.</span>}
            </label>
          ))}
        </div>
        {message && (
          <div className={cn("mt-4 border-l-2 px-3 py-2 text-sm", message.type === "ok" ? "border-ok bg-ok/5 text-ink" : "border-danger bg-danger/5 text-danger")}>
            {message.texte}
          </div>
        )}
        <Button type="submit" size="sm" className="mt-4" disabled={submitting || invalide}>
          {submitting ? "Enregistrement…" : "Enregistrer le contrat"}
        </Button>
      </form>
    </div>
  );
}

/* ─────────────────────────── Profil ─────────────────────────── */

const ENVIRONNEMENTS: Environnement[] = ["DEVELOPPEMENT", "TEST", "PRODUCTION"];

function ProfilTab({ appId }: { appId: string }) {
  const [profil, setProfil] = useState<Charge<Profile | null>>({ state: "loading", data: null });
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [couleur, setCouleur] = useState("#2563eb");
  const [supportEmail, setSupportEmail] = useState("");
  const [siteWebUrl, setSiteWebUrl] = useState("");
  const [environnement, setEnvironnement] = useState<Environnement>("DEVELOPPEMENT");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; texte: string } | null>(null);

  const charger = useCallback(() => {
    getProfile(appId)
      .then((p) => {
        setProfil({ state: "ok", data: p });
        setDescription(p.description ?? "");
        setLogoUrl(p.logoUrl ?? "");
        setCouleur(p.couleur ?? "#2563eb");
        setSupportEmail(p.supportEmail ?? "");
        setSiteWebUrl(p.siteWebUrl ?? "");
        setEnvironnement(p.environnement);
      })
      .catch(() => setProfil({ state: "error", data: null }));
  }, [appId]);

  useEffect(charger, [charger]);

  const couleurValide = /^#[0-9a-fA-F]{6}$/.test(couleur);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting || !couleurValide) return;
    setSubmitting(true);
    setMessage(null);
    const net = (v: string) => (v.trim() ? v.trim() : null);
    try {
      const p = await updateProfile(appId, {
        description: net(description),
        logoUrl: net(logoUrl),
        couleur: net(couleur),
        supportEmail: net(supportEmail),
        siteWebUrl: net(siteWebUrl),
        environnement,
      });
      setProfil({ state: "ok", data: p });
      setMessage({ type: "ok", texte: "Profil mis à jour." });
    } catch (err) {
      setMessage({ type: "err", texte: err instanceof ApiError ? err.detail || err.title : "Mise à jour impossible." });
    } finally {
      setSubmitting(false);
    }
  }

  if (profil.state === "loading") return <LoadingBlock lines={2} />;
  if (profil.state === "error" || !profil.data) return <Banner variant="error">Profil introuvable.</Banner>;

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="max-w-2xl space-y-4 border border-line bg-white p-5">
      <p className="text-[13px] text-muted">La vitrine de votre application : identité et branding déclarés par vous.</p>

      <label className="block">
        <span className="mb-1 block text-[13px] font-medium text-ink">Description</span>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
          className="w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand" />
      </label>

      <Field label="URL du logo" id="logo" placeholder="https://…/logo.png" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-ink">Couleur de marque</span>
          <div className="flex items-center gap-2">
            <input type="color" value={couleurValide ? couleur : "#2563eb"} onChange={(e) => setCouleur(e.target.value)}
              className="h-11 w-14 flex-none cursor-pointer border border-line bg-white" />
            <input value={couleur} onChange={(e) => setCouleur(e.target.value)} placeholder="#2563eb"
              className={`h-11 w-full border bg-white px-3 font-mono text-sm outline-none focus:border-brand ${couleurValide ? "border-line" : "border-danger"}`} />
          </div>
          {!couleurValide && <span className="mt-1 block text-[12px] text-danger">Format attendu : #RRGGBB.</span>}
        </label>

        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-ink">Environnement</span>
          <select value={environnement} onChange={(e) => setEnvironnement(e.target.value as Environnement)}
            className="h-11 w-full border border-line bg-white px-3 text-sm outline-none focus:border-brand">
            {ENVIRONNEMENTS.map((env) => <option key={env} value={env}>{env}</option>)}
          </select>
        </label>
      </div>

      <Field label="E-mail de support" id="support" type="email" placeholder="support@mon-app.com" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
      <Field label="Site web" id="site" placeholder="https://mon-app.com" value={siteWebUrl} onChange={(e) => setSiteWebUrl(e.target.value)} />

      {message && (
        <div className={cn("border-l-2 px-3 py-2 text-sm", message.type === "ok" ? "border-ok bg-ok/5 text-ink" : "border-danger bg-danger/5 text-danger")}>
          {message.texte}
        </div>
      )}
      <Button type="submit" size="sm" disabled={submitting || !couleurValide}>
        {submitting ? "Enregistrement…" : "Enregistrer le profil"}
      </Button>
    </form>
  );
}

/* ─────────────────────────── Clés API ─────────────────────────── */

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function ClesApiTab({ appId, appNom }: { appId: string; appNom: string }) {
  const { profil } = useAuth();
  const developerId = profil?.developerId ?? "<developerId>";

  const [cle, setCle] = useState<BusinessApiKey | null>(null);
  const [pasDeCle, setPasDeCle] = useState(false);
  const [etat, setEtat] = useState<"loading" | "error" | "ok">("loading");
  const [erreur, setErreur] = useState<string | null>(null);

  const [nouveauNom, setNouveauNom] = useState("");
  const [creation, setCreation] = useState(false);
  const [creee, setCreee] = useState<BusinessApiKeyCreated | null>(null);
  const [revele, setRevele] = useState(true);
  const [revelePersistant, setRevelePersistant] = useState(false);

  const [edition, setEdition] = useState(false);
  const [editionNom, setEditionNom] = useState("");
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [action, setAction] = useState(false);

  const charger = useCallback(() => {
    setEtat("loading"); setErreur(null); setPasDeCle(false); setCle(null);
    getBusinessApiKey(appId)
      .then((k) => { setCle(k); setEditionNom(k.name); setEtat("ok"); })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 404) { setPasDeCle(true); setEtat("ok"); }
        else { setErreur(e instanceof ApiError ? e.detail || e.title : "Chargement impossible."); setEtat("error"); }
      });
  }, [appId]);

  useEffect(charger, [charger]);

  async function onCreer() {
    if (creation) return;
    setErreur(null); setCreation(true);
    try {
      const c = await createBusinessApiKey(appId, nouveauNom);
      setCreee(c); setRevele(true); setNouveauNom(""); charger();
    } catch (e) {
      setErreur(e instanceof ApiError ? e.detail || e.title : "Création impossible.");
    } finally { setCreation(false); }
  }

  async function onRenommer() {
    const nom = editionNom.trim();
    if (!nom) return;
    setAction(true); setErreur(null);
    try { const k = await renameBusinessApiKey(appId, nom); setCle(k); setEdition(false); }
    catch (e) { setErreur(e instanceof ApiError ? e.detail || e.title : "Renommage impossible."); }
    finally { setAction(false); }
  }

  async function onRevoquer() {
    setAction(true); setErreur(null);
    try { await revokeBusinessApiKey(appId); setConfirmRevoke(false); setCle(null); setPasDeCle(true); }
    catch (e) { setErreur(e instanceof ApiError ? e.detail || e.title : "Révocation impossible."); }
    finally { setAction(false); }
  }

  const secret = cle?.apiKey ?? (creee && revele ? creee.apiKey : "<VOTRE_CLE_API>");
  const usage = `curl ${API_BASE}/v1/business-types \\
  -H "X-BC-Client-Id: ${developerId}" \\
  -H "X-BC-Api-Key: ${secret}"`;

  return (
    <div className="max-w-2xl space-y-6">
      {creee && (
        <div className="border-2 border-brand bg-tint p-5">
          <h3 className="font-display text-base font-bold text-ink">Clé « {creee.name} » créée pour {appNom}</h3>
          <p className="mt-1 text-sm text-ink">Copiez le secret maintenant : <strong>il ne sera plus jamais affiché</strong>.</p>
          <div className="mt-4 flex items-stretch gap-2">
            <div className="flex min-w-0 flex-1 items-center justify-between border border-line bg-white p-2.5">
              <code className="truncate font-mono text-sm text-ink select-all">{revele ? creee.apiKey : "•".repeat(Math.min(40, creee.apiKey.length))}</code>
              <CopyBtn value={creee.apiKey} />
            </div>
            <button type="button" onClick={() => setRevele((r) => !r)} className="grid w-11 place-items-center border border-line bg-white text-muted hover:text-ink" aria-label={revele ? "Masquer" : "Révéler"}>
              {revele ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
            </button>
          </div>
          <Button size="sm" className="mt-4" onClick={() => setCreee(null)}><IconCheck className="h-4 w-4" /> J&apos;ai copié ma clé</Button>
        </div>
      )}

      {erreur && <Banner variant="error">{erreur}</Banner>}

      <div className="border border-line bg-white p-5">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <h3 className="font-display text-sm font-semibold text-ink">Clé API de l&apos;application</h3>
          {pasDeCle && (
            <div className="flex items-center gap-2">
              <input value={nouveauNom} onChange={(e) => setNouveauNom(e.target.value)} maxLength={64} placeholder="Nom (optionnel)"
                className="h-9 w-40 border border-line bg-white px-2.5 text-sm outline-none focus:border-brand" />
              <Button size="sm" onClick={() => void onCreer()} disabled={creation}>{creation ? "…" : "+ Créer la clé"}</Button>
            </div>
          )}
        </div>

        {etat === "loading" && <div className="pt-4"><LoadingBlock lines={2} /></div>}
        {etat === "ok" && pasDeCle && (
          <p className="pt-4 text-sm text-muted">Aucune clé active. Créez-en une pour authentifier votre backend en <code className="font-mono text-[12px]">X-BC-Api-Key</code>.</p>
        )}
        {etat === "ok" && cle && (
          <div className="space-y-4 pt-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              {edition ? (
                <div className="flex items-center gap-2">
                  <input autoFocus value={editionNom} maxLength={64} onChange={(e) => setEditionNom(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") void onRenommer(); if (e.key === "Escape") setEdition(false); }}
                    className="h-9 w-48 border border-line bg-white px-2.5 text-sm outline-none focus:border-brand" />
                  <button type="button" onClick={() => void onRenommer()} disabled={action} className="text-xs font-medium text-brand hover:underline">Enregistrer</button>
                  <button type="button" onClick={() => setEdition(false)} className="text-xs text-muted hover:text-ink">Annuler</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="font-display text-[15px] font-semibold text-ink">{cle.name}</span>
                  <button type="button" onClick={() => { setEdition(true); setEditionNom(cle.name); }} className="text-xs text-muted hover:text-brand">Renommer</button>
                </div>
              )}
              <div className="mt-1.5">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", cle.status === "ACTIVE" ? "border-ok/60 bg-ok-tint text-ok-strong" : "border-line bg-subtle text-muted")}>
                  {cle.status === "ACTIVE" && <span className="h-1.5 w-1.5 rounded-full bg-ok" />}
                  {cle.status}
                </span>
              </div>
            </div>
            <div className="flex gap-6">
              <div><div className="font-mono text-[10px] uppercase tracking-wider text-muted">Créée</div><div className="mt-0.5 text-[13px] text-ink">{formatDate(cle.createdAt)}</div></div>
              <div><div className="font-mono text-[10px] uppercase tracking-wider text-muted">Dernier usage</div><div className="mt-0.5 text-[13px] text-ink">{formatDate(cle.lastUsedAt)}</div></div>
            </div>
            <div className="flex-none">
              {confirmRevoke ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">Confirmer ?</span>
                  <Button variant="danger" size="sm" onClick={() => void onRevoquer()} disabled={action}>Révoquer</Button>
                  <Button variant="secondary" size="sm" onClick={() => setConfirmRevoke(false)} disabled={action}>Non</Button>
                </div>
              ) : (
                <Button variant="danger" size="sm" onClick={() => setConfirmRevoke(true)}>Révoquer</Button>
              )}
            </div>
          </div>

          {/* Secret persistant — visible en permanence par le propriétaire */}
          <div className="border-t border-line pt-4">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">Clé API (secret)</div>
            {cle.apiKey ? (
              <div className="flex items-stretch gap-2">
                <div className="flex min-w-0 flex-1 items-center justify-between border border-line bg-white p-2.5">
                  <code className="truncate font-mono text-sm text-ink select-all">{revelePersistant ? cle.apiKey : "•".repeat(Math.min(44, cle.apiKey.length))}</code>
                  <CopyBtn value={cle.apiKey} />
                </div>
                <button type="button" onClick={() => setRevelePersistant((r) => !r)} className="grid w-11 place-items-center border border-line bg-white text-muted hover:text-ink" aria-label={revelePersistant ? "Masquer" : "Révéler"}>
                  {revelePersistant ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
                </button>
              </div>
            ) : (
              <p className="text-[13px] text-muted">Cette clé a été créée avant l&apos;affichage permanent des secrets — elle ne peut plus être ré-affichée. <strong>Révoquez-la puis recréez-en une</strong> pour obtenir une clé visible en permanence.</p>
            )}
          </div>
          </div>
        )}
      </div>

      <div className="border-l-2 border-brand bg-tint p-4 text-xs leading-relaxed text-ink">
        <span className="mb-1 block font-bold">Exemple d&apos;utilisation (machine-à-machine) :</span>
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-[11px]">{usage}</pre>
        <p className="mt-2">
          Vos applications fournissent <code className="bg-white/60 px-1 font-mono text-[11px]">X-BC-Client-Id</code> (votre
          developerId) et <code className="bg-white/60 px-1 font-mono text-[11px]">X-BC-Api-Key</code> (secret ci-dessus).
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────── Acteurs ─────────────────────────── */

function ActeursSection({ businessId, typeId, numero }: { businessId: string; typeId: string; numero: number }) {
  const [roles, setRoles] = useState<RoleMetier[]>([]);
  const [acteurs, setActeurs] = useState<Charge<ActeurMetier[]>>({ state: "loading", data: [] });
  const [roleMetierId, setRoleMetierId] = useState("");
  const [acteurKernelId, setActeurKernelId] = useState("");
  const [identifiantPersonne, setIdentifiantPersonne] = useState("");
  const [editingActorId, setEditingActorId] = useState<string | null>(null);
  const [nouveauRoleId, setNouveauRoleId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const chargerActeurs = useCallback(() => {
    listActeurs(businessId).then((data) => setActeurs({ state: "ok", data })).catch(() => setActeurs({ state: "error", data: [] }));
  }, [businessId]);

  useEffect(() => { listRoles(typeId, numero).then(setRoles).catch(() => setRoles([])); }, [typeId, numero]);
  useEffect(chargerActeurs, [chargerActeurs]);

  const roleChoisi = roles.find((r) => r.id === roleMetierId);

  async function onRattacher(e: FormEvent) {
    e.preventDefault();
    setErreur(null); setSubmitting(true);
    try {
      await rattacherActeur(businessId, roleMetierId,
        roleChoisi?.categorie === "OPERATEUR" ? acteurKernelId.trim() : null,
        roleChoisi?.categorie === "BENEFICIAIRE" ? identifiantPersonne.trim() : null);
      setRoleMetierId(""); setActeurKernelId(""); setIdentifiantPersonne(""); chargerActeurs();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Rattachement impossible.");
    } finally { setSubmitting(false); }
  }

  async function onModifierRole(actorId: string) {
    if (!nouveauRoleId) return;
    setErreur(null);
    try { await modifierRoleActeur(businessId, actorId, nouveauRoleId); setEditingActorId(null); setNouveauRoleId(""); chargerActeurs(); }
    catch (err) { setErreur(err instanceof ApiError ? err.detail || err.title : "Changement de rôle impossible."); }
  }

  async function onDetacher(a: ActeurMetier) {
    if (!window.confirm("Détacher cet acteur de l'application ?")) return;
    setErreur(null);
    try { await detacherActeur(businessId, a.id); chargerActeurs(); }
    catch (err) { setErreur(err instanceof ApiError ? err.detail || err.title : "Détachement impossible."); }
  }

  const codeDuRole = (rid: string) => roles.find((r) => r.id === rid)?.code ?? rid.slice(0, 8);

  return (
    <div className="border border-line bg-white p-5">
      {roles.length === 0 && (
        <div className="mb-5"><Banner variant="info">Déclarez d&apos;abord des rôles métier sur le type pour rattacher des acteurs.</Banner></div>
      )}
      {acteurs.state === "loading" && <LoadingBlock lines={2} />}
      {acteurs.state === "ok" && acteurs.data.length === 0 && <p className="mb-5 text-sm text-muted">Aucun acteur rattaché.</p>}
      {acteurs.state === "ok" && acteurs.data.length > 0 && (
        <ul className="mb-5 divide-y divide-line border border-line">
          {acteurs.data.map((a) => {
            const actif = a.valideJusqua === null;
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
                <code className="font-mono font-semibold text-ink">{codeDuRole(a.roleMetierId)}</code>
                <span className="font-mono text-xs text-muted">{a.acteurKernelId.slice(0, 8)}…</span>
                <span className={cn("rounded-full border px-2 py-0.5 text-[11px]", actif ? "border-ok/60 bg-ok-tint text-ok-strong" : "border-line bg-subtle text-muted")}>
                  {actif ? "Actif" : "Détaché"}
                </span>
                {actif && editingActorId !== a.id && (
                  <div className="ml-auto flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => { setEditingActorId(a.id); setNouveauRoleId(a.roleMetierId); }}>Changer de rôle</Button>
                    <Button size="sm" variant="secondary" onClick={() => onDetacher(a)}>Détacher</Button>
                  </div>
                )}
                {actif && editingActorId === a.id && (
                  <div className="ml-auto flex items-center gap-2">
                    <select value={nouveauRoleId} onChange={(e) => setNouveauRoleId(e.target.value)} className="h-9 border border-line bg-white px-2 text-sm outline-none focus:border-brand">
                      {roles.map((r) => <option key={r.id} value={r.id}>{r.code}</option>)}
                    </select>
                    <Button size="sm" onClick={() => onModifierRole(a.id)}>Enregistrer</Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditingActorId(null)}>Annuler</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {roles.length > 0 && (
        <form onSubmit={onRattacher} className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Rôle métier</span>
            <select value={roleMetierId} onChange={(e) => setRoleMetierId(e.target.value)} required className="h-11 w-full border border-line bg-white px-3 text-sm outline-none focus:border-brand">
              <option value="">— Sélectionner un rôle —</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.code} ({r.categorie})</option>)}
            </select>
          </label>
          {roleChoisi?.categorie === "OPERATEUR" && (
            <Field label="Identifiant du compte" id="acteur-kernel-id" placeholder="UUID du compte de la personne" value={acteurKernelId} onChange={(e) => setActeurKernelId(e.target.value)} required
              hint="Un opérateur possède déjà son propre compte : renseignez son identifiant. Business Core ne crée jamais de compte à sa place." />
          )}
          {roleChoisi?.categorie === "BENEFICIAIRE" && (
            <Field label="Identifiant personne" id="identifiant-personne" placeholder="ex. client-42" value={identifiantPersonne} onChange={(e) => setIdentifiantPersonne(e.target.value)} required />
          )}
          <div className="sm:col-span-2"><Button type="submit" size="sm" disabled={submitting || !roleMetierId}>{submitting ? "…" : "Rattacher"}</Button></div>
        </form>
      )}
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}

/* ─────────────────────────── Règles locales ─────────────────────────── */

function ReglesLocalesSection({ businessId }: { businessId: string }) {
  const [regles, setRegles] = useState<Charge<RegleMetier[]>>({ state: "loading", data: [] });
  const charger = useCallback(() => {
    listRulesForBusiness(businessId).then((data) => setRegles({ state: "ok", data })).catch(() => setRegles({ state: "error", data: [] }));
  }, [businessId]);
  useEffect(charger, [charger]);
  return (
    <RegleEditor
      regles={regles}
      emptyLabel="Aucune règle locale pour cette application."
      onCreate={(input) => createRuleForBusiness(businessId, input)}
      onUpdate={(ruleId, input) => updateRuleForBusiness(businessId, ruleId, input)}
      onDelete={(r) => deleteRuleForBusiness(businessId, r.id)}
      onChanged={charger}
    />
  );
}

/* ─────────────────────────── Paramètres (config) ─────────────────────────── */

function ConfigEntrepriseSection({ businessId, typeId, numero }: { businessId: string; typeId: string; numero: number }) {
  const [defautsType, setDefautsType] = useState<ConfigParam[]>([]);
  const [surcharges, setSurcharges] = useState<Charge<ConfigParam[]>>({ state: "loading", data: [] });
  const [cle, setCle] = useState("");
  const [valeur, setValeur] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const chargerSurcharges = useCallback(() => {
    listBusinessConfigParams(businessId).then((data) => setSurcharges({ state: "ok", data })).catch(() => setSurcharges({ state: "error", data: [] }));
  }, [businessId]);

  useEffect(() => { listConfigParams(typeId, numero).then(setDefautsType).catch(() => setDefautsType([])); }, [typeId, numero]);
  useEffect(chargerSurcharges, [chargerSurcharges]);

  const surchargeables = defautsType.filter((p) => !p.verrouille);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null); setSubmitting(true);
    try { await overrideBusinessConfigParam(businessId, cle, valeur.trim()); setValeur(""); chargerSurcharges(); }
    catch (err) { setErreur(err instanceof ApiError ? err.detail || err.title : "Surcharge impossible."); }
    finally { setSubmitting(false); }
  }

  return (
    <div className="border border-line bg-white p-5">
      {defautsType.length === 0 && <div className="mb-5"><Banner variant="info">Aucun paramètre par défaut déclaré au niveau du Type — rien à surcharger.</Banner></div>}
      {surcharges.state === "loading" && <LoadingBlock lines={2} />}
      {surcharges.state === "ok" && surcharges.data.length === 0 && defautsType.length > 0 && (
        <p className="mb-5 text-sm text-muted">Aucune surcharge locale — les valeurs par défaut du Type s&apos;appliquent.</p>
      )}
      {surcharges.state === "ok" && surcharges.data.length > 0 && (
        <ul className="mb-5 divide-y divide-line border border-line">
          {surcharges.data.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <code className="font-mono font-semibold text-ink">{p.cle}</code>
              <span className="text-muted">=</span>
              <span className="text-body">{p.valeur}</span>
              <span className="ml-auto font-mono text-[11px] uppercase tracking-wider text-muted">Surcharge application</span>
            </li>
          ))}
        </ul>
      )}
      {surchargeables.length > 0 && (
        <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-3 sm:items-end">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Paramètre</span>
            <select value={cle} onChange={(e) => setCle(e.target.value)} required className="h-11 w-full border border-line bg-white px-3 text-sm outline-none focus:border-brand">
              <option value="">— Sélectionner —</option>
              {surchargeables.map((p) => <option key={p.id} value={p.cle}>{p.cle} (défaut : {p.valeur})</option>)}
            </select>
          </label>
          <Field label="Nouvelle valeur" id="config-valeur" value={valeur} onChange={(e) => setValeur(e.target.value)} required />
          <Button type="submit" size="sm" disabled={submitting || !cle || !valeur.trim()}>{submitting ? "…" : "Surcharger"}</Button>
        </form>
      )}
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}

/* ─────────────────────────── Opérations (lecture seule) ─────────────────────────── */

function OperationsReadOnlySection({ businessId }: { businessId: string }) {
  const [operations, setOperations] = useState<Charge<DefinitionOperation[]>>({ state: "loading", data: [] });
  useEffect(() => {
    listOperations(businessId).then((data) => setOperations({ state: "ok", data })).catch(() => setOperations({ state: "error", data: [] }));
  }, [businessId]);
  return (
    <div className="border border-line bg-white p-5">
      <p className="mb-4 text-sm text-muted">
        Lecture seule — l&apos;exécution est un acte runtime piloté par l&apos;application terminale, pas par cette console.
      </p>
      {operations.state === "loading" && <LoadingBlock lines={2} />}
      {operations.state === "ok" && operations.data.length === 0 && (
        <EmptyState title="Aucune opération" description="Déclarez des opérations depuis la page du type métier — elles apparaîtront ici, héritées de la version épinglée." />
      )}
      {operations.state === "ok" && operations.data.length > 0 && (
        <ul className="divide-y divide-line border border-line">
          {operations.data.map((op) => (
            <li key={op.id} className="px-4 py-3 text-sm">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-ink">{op.nom}</span>
                {op.roleDeclencheur && <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] text-muted">{op.roleDeclencheur}</span>}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {op.etapes.map((e, i) => <span key={i} className="font-mono text-[11px] text-muted">{i > 0 && "→ "}{e.typeEtape}</span>)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ─────────────────────────── Activité (transactions) ─────────────────────────── */

const TAILLE_PAGE = 20;

function TransactionsSection({ businessId }: { businessId: string }) {
  const [items, setItems] = useState<Transaction[]>([]);
  const [page, setPage] = useState(0);
  const [termine, setTermine] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const chargerPage = useCallback((p: number, remplacer: boolean) => {
    setChargement(true); setErreur(null);
    listTransactions(businessId, p, TAILLE_PAGE)
      .then((res) => {
        setItems((prev) => (remplacer ? res.content : [...prev, ...res.content]));
        setTermine(res.content.length < TAILLE_PAGE); setPage(p);
      })
      .catch((err) => setErreur(err instanceof ApiError ? err.detail || err.title : "Chargement impossible."))
      .finally(() => setChargement(false));
  }, [businessId]);

  useEffect(() => { chargerPage(0, true); }, [chargerPage]);

  return (
    <div className="border border-line bg-white p-5">
      {chargement && items.length === 0 && <LoadingBlock lines={2} />}
      {!chargement && items.length === 0 && !erreur && <p className="text-sm text-muted">Aucune transaction pour cette application.</p>}
      {items.length > 0 && (
        <ul className="mb-4 divide-y divide-line border border-line">
          {items.map((t) => (
            <li key={t.transactionKernelId} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
              <span className="font-semibold text-ink">{t.montant != null ? `${t.montant} ${t.devise ?? ""}` : "—"}</span>
              <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] text-muted">{t.statut}</span>
              {t.date && <span className="ml-auto text-xs text-muted">{new Date(t.date).toLocaleString()}</span>}
            </li>
          ))}
        </ul>
      )}
      {!termine && items.length > 0 && (
        <Button size="sm" variant="secondary" onClick={() => chargerPage(page + 1, false)} disabled={chargement}>{chargement ? "…" : "Charger plus"}</Button>
      )}
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}
