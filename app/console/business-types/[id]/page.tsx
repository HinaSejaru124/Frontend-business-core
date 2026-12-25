"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  getBusinessType,
  listBusinessTypeVersions,
  createBusinessTypeVersion,
  publishBusinessTypeVersion,
  listConfigParams,
  defineConfigParam,
  publishBusinessType,
  archiveBusinessType,
  listOffres,
  createOffre,
  updateOffre,
  deleteOffre,
  listRoles,
  createRole,
  updateRole,
  deleteRole,
  listRulesForVersion,
  createRuleForVersion,
  updateRuleForVersion,
  deleteRuleForVersion,
  createOperation,
  listOperationsForVersion,
  CATALOGUE_FORMES_PRIX,
  TOUTES_CAPACITES,
  CAPACITES_SUPPORTEES,
  CATALOGUE_DECLENCHEURS,
  CATALOGUE_ETAPES,
  ApiError,
  type Charge,
  type BusinessType,
  type BusinessTypeVersion,
  type ConfigParam,
  type Offre,
  type FormePrix,
  type TypeCapacite,
  type RoleMetier,
  type CategorieActeur,
  type RegleMetier,
  type Declencheur,
  type TypeEtape,
  type EtapeOperationInput,
  type DefinitionOperation,
} from "@/lib/api";
import { Button } from "@/components/Button";
import Field from "@/components/Field";
import { Banner, ChargementEnErreur, EmptyState, LoadingBlock } from "@/components/Feedback";
import { IconPlus, IconCheck } from "@/components/icons";
import ListeOperations from "@/components/ListeOperations";
import RegleEditor from "@/components/RegleEditor";
import EtatBadge from "@/components/EtatBadge";
import { cn } from "@/lib/cn";

export default function BusinessTypeDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [type, setType] = useState<Charge<BusinessType | null>>({ state: "loading", data: null });
  const [versions, setVersions] = useState<Charge<BusinessTypeVersion[]>>({
    state: "loading",
    data: [],
  });
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
  const [action, setAction] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; texte: string } | null>(null);

  const [roles, setRoles] = useState<Charge<RoleMetier[]>>({ state: "loading", data: [] });

  const chargerRoles = useCallback(() => {
    if (selectedVersion === null) return;
    listRoles(id, selectedVersion)
      .then((data) => setRoles({ state: "ok", data }))
      .catch(() => setRoles({ state: "error", data: [] }));
  }, [id, selectedVersion]);

  useEffect(chargerRoles, [chargerRoles]);

  const chargerType = useCallback(() => {
    getBusinessType(id)
      .then((data) => setType({ state: "ok", data }))
      .catch(() => setType({ state: "error", data: null }));
  }, [id]);

  const chargerVersions = useCallback(() => {
    listBusinessTypeVersions(id)
      .then((data) => {
        setVersions({ state: "ok", data });
        if (data.length > 0 && selectedVersion === null) setSelectedVersion(data[data.length - 1].numero);
      })
      .catch(() => setVersions({ state: "error", data: [] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(chargerType, [chargerType]);
  useEffect(chargerVersions, [chargerVersions]);

  async function onCreerVersion() {
    setAction(true);
    setMessage(null);
    try {
      await createBusinessTypeVersion(id);
      setMessage({ type: "ok", texte: "Nouvelle version créée." });
      chargerVersions();
    } catch (e) {
      setMessage({ type: "err", texte: e instanceof ApiError ? e.detail || e.title : "Création impossible." });
    } finally {
      setAction(false);
    }
  }

  async function onPublierVersion(numero: number) {
    setAction(true);
    setMessage(null);
    try {
      await publishBusinessTypeVersion(id, numero);
      setMessage({ type: "ok", texte: `Version ${numero} publiée — verrouillée et utilisable.` });
      chargerVersions();
    } catch (e) {
      setMessage({ type: "err", texte: e instanceof ApiError ? e.detail || e.title : "Publication impossible." });
    } finally {
      setAction(false);
    }
  }

  async function onPublierType() {
    if (!type.data) return;
    setAction(true);
    setMessage(null);
    try {
      await publishBusinessType(type.data.id);
      setMessage({ type: "ok", texte: "Type publié." });
      chargerType();
    } catch (e) {
      setMessage({ type: "err", texte: e instanceof ApiError ? e.detail || e.title : "Publication impossible." });
    } finally {
      setAction(false);
    }
  }

  async function onArchiverType() {
    if (!type.data) return;
    setAction(true);
    setMessage(null);
    try {
      await archiveBusinessType(type.data.id);
      setMessage({ type: "ok", texte: "Type archivé." });
      chargerType();
    } catch (e) {
      setMessage({ type: "err", texte: e instanceof ApiError ? e.detail || e.title : "Archivage impossible." });
    } finally {
      setAction(false);
    }
  }

  if (type.state === "loading") return <LoadingBlock lines={3} />;
  if (type.state === "error" || !type.data) {
    return (
      <div className="animate-fade-up">
        <Link href="/console/business-types" className="text-sm text-muted hover:text-ink">← Types métier</Link>
        <div className="mt-6"><Banner variant="error">Type métier introuvable.</Banner></div>
      </div>
    );
  }

  const t = type.data;
  const versionCourante = versions.state === "ok" ? versions.data.find((v) => v.numero === selectedVersion) : null;

  return (
    <div className="animate-fade-up">
      <Link href="/console/business-types" className="text-sm text-muted hover:text-ink">← Types métier</Link>

      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t.nom}</h1>
          <div className="mt-2 flex items-center gap-2.5">
            <code className="font-mono text-[13px] text-muted">{t.code}</code>
            <EtatBadge code={t.statut} />
          </div>
        </div>
        <div className="flex flex-none gap-2">
          {t.statut === "BROUILLON" && (
            <Button variant="secondary" onClick={onPublierType} disabled={action}>Publier le type</Button>
          )}
          {t.statut === "PUBLIE" && (
            <Button variant="secondary" onClick={onArchiverType} disabled={action}>Archiver le type</Button>
          )}
        </div>
      </div>

      {message && (
        <div role="status" className={cn("mt-5 rounded-lg border-l-2 px-4 py-3 text-sm", message.type === "ok" ? "border-ok bg-ok/5 text-ink" : "border-danger bg-danger/5 text-danger")}>
          {message.texte}
        </div>
      )}

      {/* Versions */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">Versions</h2>
          <Button size="sm" onClick={onCreerVersion} disabled={action || t.statut !== "PUBLIE"}>
            <IconPlus className="h-4 w-4" /> Nouvelle version
          </Button>
        </div>

        <div className="mt-3">
          {versions.state === "loading" && <LoadingBlock lines={2} />}
          {versions.state === "error" && <ChargementEnErreur />}
          {versions.state === "ok" && versions.data.length === 0 && (
            <EmptyState title="Aucune version" description={t.statut === "PUBLIE"
              ? "Créez la première version pour pouvoir y ajouter offres, rôles, règles et opérations."
              : "Publiez d'abord le type : une version ne se crée que sur un type publié."} />
          )}
          {versions.state === "ok" && versions.data.length > 0 && (
            <div className="divide-y divide-line rounded-xl border border-line bg-surface overflow-hidden">
              {versions.data.map((v) => (
                <div key={v.id} className={cn("flex items-center gap-4 pr-5 transition-colors", selectedVersion === v.numero ? "bg-tint" : "hover:bg-subtle")}>
                  <button type="button" onClick={() => setSelectedVersion(v.numero)} aria-pressed={selectedVersion === v.numero}
                    className="flex min-w-0 flex-1 items-center gap-4 py-3.5 pl-5 text-left">
                    <span className="font-mono text-sm font-semibold text-ink">v{v.numero}</span>
                    <span className="truncate text-sm text-muted">{v.immuable ? "Utilisable par vos applications" : "Brouillon, modifiable"}</span>
                  </button>
                  {v.immuable ? (
                    <span className="inline-flex flex-none items-center gap-1.5 rounded-full border border-ok/60 bg-ok-tint px-2.5 py-0.5 text-xs font-medium text-ok-strong">
                      <IconCheck className="h-3 w-3" /> Publiée
                    </span>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => onPublierVersion(v.numero)} disabled={action}>
                      Publier cette version
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {versionCourante && (
        <>
          <section className="mt-10">
            <h2 className="text-lg font-semibold text-ink">Offres — v{versionCourante.numero}</h2>
            <OffresSection typeId={id} numero={versionCourante.numero} />
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-semibold text-ink">Rôles métier — v{versionCourante.numero}</h2>
            <RolesSection typeId={id} numero={versionCourante.numero} roles={roles} charger={chargerRoles} />
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-semibold text-ink">Règles — v{versionCourante.numero}</h2>
            <ReglesSection typeId={id} numero={versionCourante.numero} />
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-semibold text-ink">Opérations — v{versionCourante.numero}</h2>
            <OperationsSection key={versionCourante.numero} typeId={id} numero={versionCourante.numero}
              roles={roles.data} modifiable={!versionCourante.immuable} />
          </section>

          {/* Configuration de la version sélectionnée */}
          <section className="mt-10">
            <h2 className="text-lg font-semibold text-ink">
              Configuration — v{versionCourante.numero}
              {versionCourante.immuable && <span className="ml-2 text-sm font-normal text-muted">(publiée, mais les paramètres restent modifiables sauf s&apos;ils sont verrouillés)</span>}
            </h2>
            <ConfigParamsSection typeId={id} numero={versionCourante.numero} />
          </section>
        </>
      )}
    </div>
  );
}

function ConfigParamsSection({ typeId, numero }: { typeId: string; numero: number }) {
  const [params, setParams] = useState<Charge<ConfigParam[]>>({
    state: "loading",
    data: [],
  });
  const [cle, setCle] = useState("");
  const [valeur, setValeur] = useState("");
  const [verrouille, setVerrouille] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(() => {
    listConfigParams(typeId, numero)
      .then((data) => setParams({ state: "ok", data }))
      .catch(() => setParams({ state: "error", data: [] }));
  }, [typeId, numero]);

  useEffect(charger, [charger]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSubmitting(true);
    try {
      await defineConfigParam(typeId, numero, cle.trim(), valeur.trim(), verrouille);
      setCle("");
      setValeur("");
      setVerrouille(false);
      charger();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Enregistrement impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-line bg-surface p-5">
      {params.state === "loading" && <LoadingBlock lines={2} />}
      {params.state === "error" && <ChargementEnErreur />}
      {params.state === "ok" && params.data.length > 0 && (
        <ul className="mb-5 divide-y divide-line rounded-lg border border-line">
          {params.data.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-sm">
              <code className="font-mono font-semibold text-ink">{p.cle}</code>
              <span className="text-muted">=</span>
              <span className="text-body">{p.valeur}</span>
              {p.verrouille && (
                <span className="ml-auto font-mono text-[11px] uppercase tracking-wider text-muted">Verrouillé</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {params.state === "ok" && params.data.length === 0 && (
        <p className="mb-5 text-sm text-muted">Aucun paramètre pour cette version.</p>
      )}

      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <Field label="Clé" id="cle" placeholder="ex. devise" value={cle} onChange={(e) => setCle(e.target.value)} required />
        <Field label="Valeur" id="valeur" placeholder="ex. XOF" value={valeur} onChange={(e) => setValeur(e.target.value)} required />
        <label className="flex items-center gap-2 pb-2.5 text-sm text-ink">
          <input type="checkbox" checked={verrouille} onChange={(e) => setVerrouille(e.target.checked)} />
          Verrouillé
        </label>
        <Button type="submit" size="sm" disabled={submitting || !cle.trim() || !valeur.trim()}>
          {submitting ? "…" : "Ajouter"}
        </Button>
      </form>
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}

const OFFRE_VIDE = { nom: "", formePrix: "FIXE" as FormePrix, prix: "", capacites: new Set<TypeCapacite>() };

function OffresSection({ typeId, numero }: { typeId: string; numero: number }) {
  const [offres, setOffres] = useState<Charge<Offre[]>>({
    state: "loading",
    data: [],
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(OFFRE_VIDE);
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(() => {
    listOffres(typeId, numero)
      .then((data) => setOffres({ state: "ok", data }))
      .catch(() => setOffres({ state: "error", data: [] }));
  }, [typeId, numero]);

  useEffect(charger, [charger]);

  function commencerEdition(o: Offre) {
    setEditingId(o.id);
    setForm({
      nom: o.nom,
      formePrix: o.formePrix,
      prix: o.prix != null ? String(o.prix) : "",
      capacites: new Set(o.capacites.map((c) => c.type)),
    });
    setErreur(null);
  }

  function annuler() {
    setEditingId(null);
    setForm(OFFRE_VIDE);
    setErreur(null);
  }

  function toggleCapacite(type: TypeCapacite) {
    setForm((f) => {
      const capacites = new Set(f.capacites);
      if (capacites.has(type)) capacites.delete(type);
      else capacites.add(type);
      return { ...f, capacites };
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSubmitting(true);
    try {
      const input = {
        nom: form.nom.trim(),
        formePrix: form.formePrix,
        prix: form.formePrix === "FIXE" ? Number(form.prix) : null,
        capacites: Array.from(form.capacites),
      };
      if (editingId) await updateOffre(typeId, numero, editingId, input);
      else await createOffre(typeId, numero, input);
      annuler();
      charger();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Enregistrement impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onSupprimer(o: Offre) {
    if (!window.confirm(`Supprimer l'offre « ${o.nom} » ?`)) return;
    setErreur(null);
    try {
      await deleteOffre(typeId, numero, o.id);
      charger();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Suppression impossible.");
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-line bg-surface p-5">
      {offres.state === "loading" && <LoadingBlock lines={2} />}
      {offres.state === "error" && <ChargementEnErreur />}
      {offres.state === "ok" && offres.data.length === 0 && (
        <p className="mb-5 text-sm text-muted">Aucune offre pour cette version.</p>
      )}
      {offres.state === "ok" && offres.data.length > 0 && (
        <ul className="mb-5 divide-y divide-line rounded-lg border border-line">
          {offres.data.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-sm">
              <span className="font-semibold text-ink">{o.nom}</span>
              <span className="text-muted">{o.formePrix}{o.prix != null ? ` · ${o.prix}` : ""}</span>
              <div className="flex gap-1.5">
                {o.capacites.map((c) => (
                  <span key={c.id} className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] text-muted">
                    {c.type}
                  </span>
                ))}
              </div>
              <div className="ml-auto flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => commencerEdition(o)}>Modifier</Button>
                <Button size="sm" variant="secondary" onClick={() => onSupprimer(o)}>Supprimer</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Nom" id="offre-nom" placeholder="ex. Paracétamol 500mg" value={form.nom}
          onChange={(e) => setForm((f) => ({ ...f, nom: e.target.value }))} required />
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Forme de prix</span>
          <select value={form.formePrix}
            onChange={(e) => setForm((f) => ({ ...f, formePrix: e.target.value as FormePrix }))}
            className="h-11 w-full border border-line bg-surface px-3 text-sm outline-none focus:border-brand">
            {CATALOGUE_FORMES_PRIX.map((fp) => <option key={fp} value={fp}>{fp}</option>)}
          </select>
        </label>
        {form.formePrix === "FIXE" && (
          <Field label="Prix" id="offre-prix" type="number" min="0.01" step="0.01" value={form.prix}
            onChange={(e) => setForm((f) => ({ ...f, prix: e.target.value }))} required />
        )}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-ink">Capacités</span>
          <div className="flex flex-wrap gap-3">
            {TOUTES_CAPACITES.map((cap) => {
              const supportee = CAPACITES_SUPPORTEES.includes(cap);
              return (
                <label key={cap} title={supportee ? undefined : "Non disponible : capacité non encore supportée par le moteur"}
                  className={cn("flex items-center gap-1.5 text-sm", supportee ? "text-ink" : "cursor-not-allowed text-muted/60")}>
                  <input type="checkbox" disabled={!supportee} checked={form.capacites.has(cap)}
                    onChange={() => toggleCapacite(cap)} />
                  {cap}
                </label>
              );
            })}
          </div>
        </div>
        <div className="sm:col-span-2 flex gap-2">
          <Button type="submit" size="sm" disabled={submitting || !form.nom.trim()}>
            {submitting ? "…" : editingId ? "Enregistrer" : "Déclarer l'offre"}
          </Button>
          {editingId && <Button type="button" size="sm" variant="secondary" onClick={annuler}>Annuler</Button>}
        </div>
      </form>
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}

const ROLE_VIDE = { code: "", categorie: "OPERATEUR" as CategorieActeur };

/** Les rôles sont chargés par la page : la déclaration d'une opération en a besoin aussi. */
function RolesSection({ typeId, numero, roles, charger }: {
  typeId: string; numero: number; roles: Charge<RoleMetier[]>; charger: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(ROLE_VIDE);
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function commencerEdition(r: RoleMetier) {
    setEditingId(r.id);
    setForm({ code: r.code, categorie: r.categorie });
    setErreur(null);
  }

  function annuler() {
    setEditingId(null);
    setForm(ROLE_VIDE);
    setErreur(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSubmitting(true);
    try {
      if (editingId) await updateRole(typeId, numero, editingId, form.code.trim());
      else await createRole(typeId, numero, form.code.trim(), form.categorie);
      annuler();
      charger();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Enregistrement impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onSupprimer(r: RoleMetier) {
    if (!window.confirm(`Supprimer le rôle « ${r.code} » ?`)) return;
    setErreur(null);
    try {
      await deleteRole(typeId, numero, r.id);
      charger();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Suppression impossible.");
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-line bg-surface p-5">
      {roles.state === "loading" && <LoadingBlock lines={2} />}
      {roles.state === "error" && <ChargementEnErreur />}
      {roles.state === "ok" && roles.data.length === 0 && (
        <p className="mb-5 text-sm text-muted">Aucun rôle métier pour cette version.</p>
      )}
      {roles.state === "ok" && roles.data.length > 0 && (
        <ul className="mb-5 divide-y divide-line rounded-lg border border-line">
          {roles.data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-sm">
              <code className="font-mono font-semibold text-ink">{r.code}</code>
              <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] text-muted">{r.categorie}</span>
              <div className="ml-auto flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => commencerEdition(r)}>Modifier</Button>
                <Button size="sm" variant="secondary" onClick={() => onSupprimer(r)}>Supprimer</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <Field label="Code" id="role-code" placeholder="ex. CAISSIER" value={form.code}
          onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} required />
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Catégorie</span>
          <select value={form.categorie} disabled={!!editingId}
            onChange={(e) => setForm((f) => ({ ...f, categorie: e.target.value as CategorieActeur }))}
            className="h-11 w-full border border-line bg-surface px-3 text-sm outline-none focus:border-brand disabled:bg-subtle disabled:text-muted">
            <option value="OPERATEUR">OPERATEUR</option>
            <option value="BENEFICIAIRE">BENEFICIAIRE</option>
          </select>
          {editingId && <span className="mt-1 block text-xs text-muted">La catégorie ne se change jamais après création.</span>}
        </label>
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={submitting || !form.code.trim()}>
            {submitting ? "…" : editingId ? "Enregistrer" : "Déclarer le rôle"}
          </Button>
          {editingId && <Button type="button" size="sm" variant="secondary" onClick={annuler}>Annuler</Button>}
        </div>
      </form>
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}

function ReglesSection({ typeId, numero }: { typeId: string; numero: number }) {
  const [regles, setRegles] = useState<Charge<RegleMetier[]>>({
    state: "loading",
    data: [],
  });

  const charger = useCallback(() => {
    listRulesForVersion(typeId, numero)
      .then((data) => setRegles({ state: "ok", data }))
      .catch(() => setRegles({ state: "error", data: [] }));
  }, [typeId, numero]);

  useEffect(charger, [charger]);

  return (
    <RegleEditor
      regles={regles}
      emptyLabel="Aucune règle pour cette version."
      onCreate={(input) => createRuleForVersion(typeId, numero, input)}
      onUpdate={(ruleId, input) => updateRuleForVersion(typeId, numero, ruleId, input)}
      onDelete={(r) => deleteRuleForVersion(typeId, numero, r.id)}
      onChanged={charger}
    />
  );
}

function OperationsSection({ typeId, numero, roles, modifiable }: {
  typeId: string; numero: number; roles: RoleMetier[]; modifiable: boolean;
}) {
  const [operations, setOperations] = useState<Charge<DefinitionOperation[]>>({ state: "loading", data: [] });
  const [nom, setNom] = useState("");
  const [roleDeclencheur, setRoleDeclencheur] = useState("");
  const [declencheurRegles, setDeclencheurRegles] = useState<Declencheur>("AVANT_VENTE");
  const [etapes, setEtapes] = useState<TypeEtape[]>([]);
  const [etapeAAjouter, setEtapeAAjouter] = useState<TypeEtape>(CATALOGUE_ETAPES[0]);
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(() => {
    listOperationsForVersion(typeId, numero)
      .then((data) => setOperations({ state: "ok", data }))
      .catch(() => setOperations({ state: "error", data: [] }));
  }, [typeId, numero]);

  useEffect(charger, [charger]);

  function ajouterEtape() {
    setEtapes((e) => [...e, etapeAAjouter]);
  }
  function retirerEtape(index: number) {
    setEtapes((e) => e.filter((_, i) => i !== index));
  }
  function deplacerEtape(index: number, direction: -1 | 1) {
    setEtapes((e) => {
      const cible = index + direction;
      if (cible < 0 || cible >= e.length) return e;
      const copie = [...e];
      [copie[index], copie[cible]] = [copie[cible], copie[index]];
      return copie;
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSubmitting(true);
    try {
      const etapesInput: EtapeOperationInput[] = etapes.map((typeEtape, ordre) => ({ ordre, typeEtape }));
      await createOperation(typeId, numero, nom.trim(), roleDeclencheur, declencheurRegles, etapesInput);
      charger();
      setNom("");
      setEtapes([]);
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Déclaration impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-line bg-surface p-5">
      <ListeOperations operations={operations}
        vide={<p className="mb-5 text-sm text-muted">Aucune opération pour cette version.</p>} />

      {!modifiable ? (
        <p className="mt-4 text-sm text-muted">Version publiée : ses opérations ne changent plus. Créez une nouvelle version pour en ajouter.</p>
      ) : (
      <form onSubmit={onSubmit} className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field label="Nom de l'opération" id="op-nom" placeholder="ex. vente" value={nom}
          onChange={(e) => setNom(e.target.value)} required />
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Rôle déclencheur</span>
          <select value={roleDeclencheur} onChange={(e) => setRoleDeclencheur(e.target.value)}
            className="h-11 w-full border border-line bg-surface px-3 text-sm outline-none focus:border-brand">
            <option value="">Aucun : votre application décide qui peut la lancer</option>
            {roles.filter((r) => r.categorie === "OPERATEUR").map((r) => <option key={r.id} value={r.code}>{r.code}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Déclencheur de règles</span>
          <select value={declencheurRegles}
            onChange={(e) => setDeclencheurRegles(e.target.value as Declencheur)}
            className="h-11 w-full border border-line bg-surface px-3 text-sm outline-none focus:border-brand">
            {CATALOGUE_DECLENCHEURS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>

        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium text-ink">Étapes (dans l&apos;ordre)</span>
          {etapes.length === 0 && <p className="mb-2 text-sm text-muted">Aucune étape ajoutée.</p>}
          {etapes.length > 0 && (
            <ol className="mb-3 divide-y divide-line rounded-lg border border-line">
              {etapes.map((typeEtape, index) => (
                <li key={`${typeEtape}-${index}`} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <span className="font-mono text-xs text-muted">{index}</span>
                  <span className="font-semibold text-ink">{typeEtape}</span>
                  <div className="ml-auto flex gap-1">
                    <Button type="button" size="sm" variant="secondary" onClick={() => deplacerEtape(index, -1)} disabled={index === 0}>↑</Button>
                    <Button type="button" size="sm" variant="secondary" onClick={() => deplacerEtape(index, 1)} disabled={index === etapes.length - 1}>↓</Button>
                    <Button type="button" size="sm" variant="secondary" onClick={() => retirerEtape(index)}>Retirer</Button>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <div className="flex flex-wrap gap-2">
            <select value={etapeAAjouter} onChange={(e) => setEtapeAAjouter(e.target.value as TypeEtape)}
              className="h-11 min-w-40 flex-1 border border-line bg-surface px-3 text-sm outline-none focus:border-brand">
              {CATALOGUE_ETAPES.map((et) => <option key={et} value={et}>{et}</option>)}
            </select>
            <Button type="button" size="sm" variant="secondary" onClick={ajouterEtape}>Ajouter à la séquence</Button>
          </div>
        </div>

        <div className="sm:col-span-2">
          <Button type="submit" size="sm" disabled={submitting || !nom.trim() || etapes.length === 0}>
            {submitting ? "…" : "Déclarer l'opération"}
          </Button>
        </div>
      </form>
      )}
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}
