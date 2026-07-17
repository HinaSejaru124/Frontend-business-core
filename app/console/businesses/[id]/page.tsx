"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  getBusiness,
  changerCycleVie,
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
  ApiError,
  type Business,
  type CycleVie,
  type RoleMetier,
  type ActeurMetier,
  type RegleMetier,
  type ConfigParam,
  type DefinitionOperation,
  type Transaction,
} from "@/lib/api";
import { Button } from "@/components/Button";
import Field from "@/components/Field";
import { Banner, EmptyState, LoadingBlock } from "@/components/Feedback";
import RegleEditor from "@/components/RegleEditor";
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

export default function BusinessDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [business, setBusiness] = useState<Charge<Business | null>>({ state: "loading", data: null });
  const [action, setAction] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; texte: string } | null>(null);

  const charger = useCallback(() => {
    getBusiness(id)
      .then((data) => setBusiness({ state: "ok", data }))
      .catch(() => setBusiness({ state: "error", data: null }));
  }, [id]);

  useEffect(charger, [charger]);

  async function onChangerCycleVie(cycleVie: CycleVie) {
    setAction(true);
    setMessage(null);
    try {
      await changerCycleVie(id, cycleVie);
      setMessage({ type: "ok", texte: `Cycle de vie mis à jour : ${cycleVie}.` });
      charger();
    } catch (e) {
      setMessage({ type: "err", texte: e instanceof ApiError ? e.detail || e.title : "Changement impossible." });
    } finally {
      setAction(false);
    }
  }

  if (business.state === "loading") return <LoadingBlock lines={3} />;
  if (business.state === "error" || !business.data) {
    return (
      <div className="animate-fade-up">
        <Link href="/console/businesses" className="text-sm text-muted hover:text-ink">← Entreprises</Link>
        <div className="mt-6"><Banner variant="error">Entreprise introuvable.</Banner></div>
      </div>
    );
  }

  const b = business.data;

  return (
    <div className="animate-fade-up">
      <Link href="/console/businesses" className="text-sm text-muted hover:text-ink">← Entreprises</Link>

      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-wider text-brand">Entreprise</div>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink">{b.nom}</h1>
          <div className="mt-2 flex items-center gap-2.5">
            <code className="font-mono text-[13px] text-muted">v{b.versionNumber} · {b.id.slice(0, 8)}…</code>
            <StatutBadge value={b.cycleVie} />
          </div>
        </div>
        <div className="flex flex-none gap-2">
          {b.cycleVie === "ACTIVE" && (
            <Button variant="secondary" onClick={() => onChangerCycleVie("SUSPENDUE")} disabled={action}>Suspendre</Button>
          )}
          {b.cycleVie === "SUSPENDUE" && (
            <Button variant="secondary" onClick={() => onChangerCycleVie("ACTIVE")} disabled={action}>Réactiver</Button>
          )}
          {b.cycleVie !== "FERMEE" && (
            <Button variant="secondary" onClick={() => onChangerCycleVie("FERMEE")} disabled={action}>Fermer</Button>
          )}
          {b.cycleVie === "FERMEE" && (
            <Button variant="secondary" onClick={() => onChangerCycleVie("ACTIVE")} disabled={action}>Rouvrir</Button>
          )}
        </div>
      </div>

      {message && (
        <div className={cn("mt-5 rounded-lg border-l-2 px-4 py-3 text-sm", message.type === "ok" ? "border-ok bg-ok/5 text-ink" : "border-danger bg-danger/5 text-danger")}>
          {message.texte}
        </div>
      )}

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-ink">Acteurs</h2>
        <ActeursSection businessId={id} typeId={b.typeId} numero={b.versionNumber} />
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-ink">Règles locales</h2>
        <ReglesLocalesSection businessId={id} />
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-ink">Configuration</h2>
        <ConfigEntrepriseSection businessId={id} typeId={b.typeId} numero={b.versionNumber} />
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-ink">Opérations</h2>
        <p className="mt-1 text-sm text-muted">
          Lecture seule — l&apos;exécution est un acte runtime piloté par l&apos;application terminale,
          pas par cette console.
        </p>
        <OperationsReadOnlySection businessId={id} />
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-ink">Transactions</h2>
        <TransactionsSection businessId={id} />
      </section>
    </div>
  );
}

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
    listActeurs(businessId)
      .then((data) => setActeurs({ state: "ok", data }))
      .catch(() => setActeurs({ state: "error", data: [] }));
  }, [businessId]);

  useEffect(() => {
    listRoles(typeId, numero).then(setRoles).catch(() => setRoles([]));
  }, [typeId, numero]);

  useEffect(chargerActeurs, [chargerActeurs]);

  const roleChoisi = roles.find((r) => r.id === roleMetierId);

  async function onRattacher(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSubmitting(true);
    try {
      await rattacherActeur(
        businessId,
        roleMetierId,
        roleChoisi?.categorie === "OPERATEUR" ? acteurKernelId.trim() : null,
        roleChoisi?.categorie === "BENEFICIAIRE" ? identifiantPersonne.trim() : null
      );
      setRoleMetierId("");
      setActeurKernelId("");
      setIdentifiantPersonne("");
      chargerActeurs();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Rattachement impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onModifierRole(actorId: string) {
    if (!nouveauRoleId) return;
    setErreur(null);
    try {
      await modifierRoleActeur(businessId, actorId, nouveauRoleId);
      setEditingActorId(null);
      setNouveauRoleId("");
      chargerActeurs();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Changement de rôle impossible.");
    }
  }

  async function onDetacher(a: ActeurMetier) {
    if (!window.confirm("Détacher cet acteur de l'entreprise ?")) return;
    setErreur(null);
    try {
      await detacherActeur(businessId, a.id);
      chargerActeurs();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Détachement impossible.");
    }
  }

  function codeDuRole(roleMetierId: string): string {
    return roles.find((r) => r.id === roleMetierId)?.code ?? roleMetierId.slice(0, 8);
  }

  return (
    <div className="mt-3 border border-line bg-white p-5">
      {roles.length === 0 && (
        <div className="mb-5">
          <Banner variant="info">Déclarez d&apos;abord des rôles métier sur le type pour pouvoir rattacher des acteurs.</Banner>
        </div>
      )}

      {acteurs.state === "loading" && <LoadingBlock lines={2} />}
      {acteurs.state === "ok" && acteurs.data.length === 0 && (
        <p className="mb-5 text-sm text-muted">Aucun acteur rattaché.</p>
      )}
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
                    <Button size="sm" variant="secondary" onClick={() => { setEditingActorId(a.id); setNouveauRoleId(a.roleMetierId); }}>
                      Changer de rôle
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => onDetacher(a)}>Détacher</Button>
                  </div>
                )}
                {actif && editingActorId === a.id && (
                  <div className="ml-auto flex items-center gap-2">
                    <select value={nouveauRoleId} onChange={(e) => setNouveauRoleId(e.target.value)}
                      className="h-9 border border-line bg-white px-2 text-sm outline-none focus:border-brand">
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
            <select value={roleMetierId} onChange={(e) => setRoleMetierId(e.target.value)} required
              className="h-11 w-full border border-line bg-white px-3 text-sm outline-none focus:border-brand">
              <option value="">— Sélectionner un rôle —</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.code} ({r.categorie})</option>)}
            </select>
          </label>
          {roleChoisi?.categorie === "OPERATEUR" && (
            <Field label="Identité kernel déjà connue (acteurKernelId)" id="acteur-kernel-id"
              placeholder="UUID de l'identité kernel" value={acteurKernelId}
              onChange={(e) => setActeurKernelId(e.target.value)} required
              hint="Business Core ne crée jamais d'identité pour un opérateur : une personne inconnue doit s'inscrire elle-même." />
          )}
          {roleChoisi?.categorie === "BENEFICIAIRE" && (
            <Field label="Identifiant personne" id="identifiant-personne" placeholder="ex. client-42"
              value={identifiantPersonne} onChange={(e) => setIdentifiantPersonne(e.target.value)} required />
          )}
          <div className="sm:col-span-2">
            <Button type="submit" size="sm" disabled={submitting || !roleMetierId}>
              {submitting ? "…" : "Rattacher"}
            </Button>
          </div>
        </form>
      )}
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}

function ReglesLocalesSection({ businessId }: { businessId: string }) {
  const [regles, setRegles] = useState<Charge<RegleMetier[]>>({ state: "loading", data: [] });

  const charger = useCallback(() => {
    listRulesForBusiness(businessId)
      .then((data) => setRegles({ state: "ok", data }))
      .catch(() => setRegles({ state: "error", data: [] }));
  }, [businessId]);

  useEffect(charger, [charger]);

  return (
    <RegleEditor
      regles={regles}
      emptyLabel="Aucune règle locale pour cette entreprise."
      onCreate={(input) => createRuleForBusiness(businessId, input)}
      onUpdate={(ruleId, input) => updateRuleForBusiness(businessId, ruleId, input)}
      onDelete={(r) => deleteRuleForBusiness(businessId, r.id)}
      onChanged={charger}
    />
  );
}

function ConfigEntrepriseSection({ businessId, typeId, numero }: { businessId: string; typeId: string; numero: number }) {
  const [defautsType, setDefautsType] = useState<ConfigParam[]>([]);
  const [surcharges, setSurcharges] = useState<Charge<ConfigParam[]>>({ state: "loading", data: [] });
  const [cle, setCle] = useState("");
  const [valeur, setValeur] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const chargerSurcharges = useCallback(() => {
    listBusinessConfigParams(businessId)
      .then((data) => setSurcharges({ state: "ok", data }))
      .catch(() => setSurcharges({ state: "error", data: [] }));
  }, [businessId]);

  useEffect(() => {
    listConfigParams(typeId, numero).then(setDefautsType).catch(() => setDefautsType([]));
  }, [typeId, numero]);

  useEffect(chargerSurcharges, [chargerSurcharges]);

  const parametresSurchargeables = defautsType.filter((p) => !p.verrouille);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSubmitting(true);
    try {
      await overrideBusinessConfigParam(businessId, cle, valeur.trim());
      setValeur("");
      chargerSurcharges();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Surcharge impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-3 border border-line bg-white p-5">
      {defautsType.length === 0 && (
        <div className="mb-5">
          <Banner variant="info">Aucun paramètre par défaut déclaré au niveau du Type — rien à surcharger ici.</Banner>
        </div>
      )}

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
              <span className="ml-auto font-mono text-[11px] uppercase tracking-wider text-muted">Surcharge entreprise</span>
            </li>
          ))}
        </ul>
      )}

      {parametresSurchargeables.length > 0 && (
        <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-3 sm:items-end">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Paramètre</span>
            <select value={cle} onChange={(e) => setCle(e.target.value)} required
              className="h-11 w-full border border-line bg-white px-3 text-sm outline-none focus:border-brand">
              <option value="">— Sélectionner —</option>
              {parametresSurchargeables.map((p) => (
                <option key={p.id} value={p.cle}>{p.cle} (défaut : {p.valeur})</option>
              ))}
            </select>
          </label>
          <Field label="Nouvelle valeur" id="config-valeur" value={valeur}
            onChange={(e) => setValeur(e.target.value)} required />
          <Button type="submit" size="sm" disabled={submitting || !cle || !valeur.trim()}>
            {submitting ? "…" : "Surcharger"}
          </Button>
        </form>
      )}
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}

function OperationsReadOnlySection({ businessId }: { businessId: string }) {
  const [operations, setOperations] = useState<Charge<DefinitionOperation[]>>({ state: "loading", data: [] });

  useEffect(() => {
    listOperations(businessId)
      .then((data) => setOperations({ state: "ok", data }))
      .catch(() => setOperations({ state: "error", data: [] }));
  }, [businessId]);

  return (
    <div className="mt-3 border border-line bg-white p-5">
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
                {op.roleDeclencheur && (
                  <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] text-muted">{op.roleDeclencheur}</span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {op.etapes.map((e, i) => (
                  <span key={i} className="font-mono text-[11px] text-muted">
                    {i > 0 && "→ "}{e.typeEtape}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const TAILLE_PAGE = 20;

function TransactionsSection({ businessId }: { businessId: string }) {
  const [items, setItems] = useState<Transaction[]>([]);
  const [page, setPage] = useState(0);
  const [termine, setTermine] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const chargerPage = useCallback((p: number, remplacer: boolean) => {
    setChargement(true);
    setErreur(null);
    listTransactions(businessId, p, TAILLE_PAGE)
      .then((res) => {
        setItems((prev) => (remplacer ? res.content : [...prev, ...res.content]));
        setTermine(res.content.length < TAILLE_PAGE);
        setPage(p);
      })
      .catch((err) => setErreur(err instanceof ApiError ? err.detail || err.title : "Chargement impossible."))
      .finally(() => setChargement(false));
  }, [businessId]);

  useEffect(() => { chargerPage(0, true); }, [chargerPage]);

  return (
    <div className="mt-3 border border-line bg-white p-5">
      {chargement && items.length === 0 && <LoadingBlock lines={2} />}
      {!chargement && items.length === 0 && !erreur && (
        <p className="text-sm text-muted">Aucune transaction pour cette entreprise.</p>
      )}
      {items.length > 0 && (
        <ul className="mb-4 divide-y divide-line border border-line">
          {items.map((t) => (
            <li key={t.transactionKernelId} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
              <span className="font-semibold text-ink">
                {t.montant != null ? `${t.montant} ${t.devise ?? ""}` : "—"}
              </span>
              <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] text-muted">{t.statut}</span>
              {t.date && <span className="ml-auto text-xs text-muted">{new Date(t.date).toLocaleString()}</span>}
            </li>
          ))}
        </ul>
      )}
      {!termine && items.length > 0 && (
        <Button size="sm" variant="secondary" onClick={() => chargerPage(page + 1, false)} disabled={chargement}>
          {chargement ? "…" : "Charger plus"}
        </Button>
      )}
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}
