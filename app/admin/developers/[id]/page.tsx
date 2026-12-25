"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  adminDeveloperDetail,
  adminBlockDeveloper,
  adminUnblockDeveloper,
  adminRevokeKey,
  adminChangeDeveloperPlan,
  adminPricing,
  type AdminDeveloperDetail,
} from "@/lib/api";
import { LoadingBlock } from "@/components/Feedback";
import { PlanBadge, StatutBadge, ConsoBar } from "@/components/admin-ui";
import { Kpi, Panel, EmptyLine, LoadError, nf } from "@/components/admin-kit";
import {
  IconLayers,
  IconKey,
  IconActivity,
  IconShield,
  IconClock,
  IconLock,
  IconArrowRight,
  IconBan,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
} from "@/components/icons";
import { etat } from "@/lib/format";
import { cn } from "@/lib/cn";

function dateFr(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "—";
  }
}

type Confirm = { titre: string; message: string; danger?: boolean; libelle: string; onOk: () => Promise<void> } | null;
type Toast = { ok: boolean; texte: string } | null;

export default function AdminDeveloperManage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<AdminDeveloperDetail | null>(null);
  const [plans, setPlans] = useState<string[]>([]);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [planChoisi, setPlanChoisi] = useState<string>("");
  const [ouverts, setOuverts] = useState<Set<string>>(new Set());

  const charger = useCallback(() => {
    setErr(false);
    adminDeveloperDetail(id)
      .then((d) => {
        setData(d);
        setPlanChoisi(d.resume.plan);
      })
      .catch(() => setErr(true));
  }, [id]);

  useEffect(() => {
    charger();
    adminPricing().then((rows) => setPlans(rows.map((r) => r.code))).catch(() => setPlans(["FREE", "PRO", "ENTERPRISE"]));
  }, [charger]);

  function afficherToast(ok: boolean, texte: string) {
    setToast({ ok, texte });
    setTimeout(() => setToast(null), 4000);
  }

  async function executer(action: () => Promise<void>, succes: string) {
    setBusy(true);
    try {
      await action();
      setConfirm(null);
      afficherToast(true, succes);
      charger();
    } catch (e) {
      setConfirm(null);
      const detail = e instanceof Error ? e.message : "Action impossible.";
      afficherToast(false, detail);
    } finally {
      setBusy(false);
    }
  }

  const clesParApp = useMemo(() => {
    const m = new Map<string, AdminDeveloperDetail["cles"]>();
    for (const c of data?.cles ?? []) {
      const k = c.applicationId ?? "—";
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(c);
    }
    return m;
  }, [data]);

  if (err) return <LoadError>Impossible de charger ce développeur.</LoadError>;
  if (!data)
    return (
      <div className="rounded-xl border border-line bg-surface p-6">
        <LoadingBlock lines={5} />
      </div>
    );

  const r = data.resume;
  const bloque = r.status !== "ACTIVE";
  const clesOrphelines = clesParApp.get("—") ?? [];

  function toggleApp(appId: string) {
    setOuverts((s) => {
      const n = new Set(s);
      if (n.has(appId)) n.delete(appId);
      else n.add(appId);
      return n;
    });
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-5">
      <Link href="/admin/developers" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand hover:underline">
        <IconArrowRight className="h-4 w-4 rotate-180" /> Retour aux développeurs
      </Link>

      {/* En-tête profil + actions */}
      <Panel bodyClassName="p-5">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid h-14 w-14 flex-none place-items-center rounded-full bg-brand font-mono text-xl font-bold text-white shadow-sm">
            {r.email.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[19px] font-bold text-ink" title={r.email}>{r.email}</h1>
              <PlanBadge plan={r.plan} />
              <StatutBadge status={r.status} />
            </div>
            <div className="mt-1 font-mono text-[12px] text-muted">{r.id}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-line pt-4">
          {/* Forcer un forfait */}
          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted">Forfait</label>
            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={planChoisi}
                  onChange={(e) => setPlanChoisi(e.target.value)}
                  className="h-9 appearance-none rounded-lg border border-line bg-surface pl-3 pr-8 text-[13px] text-body outline-none focus:border-brand"
                >
                  {plans.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              </div>
              <button
                disabled={planChoisi === r.plan}
                onClick={() =>
                  setConfirm({
                    titre: "Changer le forfait",
                    message: `Passer ${r.email} au forfait ${planChoisi} ? Son quota change immédiatement.`,
                    libelle: "Appliquer",
                    onOk: () => adminChangeDeveloperPlan(id, planChoisi),
                  })
                }
                className="h-9 rounded-lg bg-brand px-3.5 text-[13px] font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted"
              >
                Appliquer
              </button>
            </div>
          </div>

          <div className="ml-auto flex items-end gap-2">
            {/* Bloquer / Débloquer */}
            <button
              onClick={() =>
                setConfirm({
                  titre: bloque ? "Débloquer le développeur" : "Bloquer le développeur",
                  message: bloque
                    ? `Réactiver ${r.email} ? Ses clés API refonctionneront.`
                    : `Suspendre ${r.email} ? Ses clés API cesseront immédiatement de fonctionner.`,
                  danger: !bloque,
                  libelle: bloque ? "Débloquer" : "Bloquer",
                  onOk: () => (bloque ? adminUnblockDeveloper(id) : adminBlockDeveloper(id)),
                })
              }
              className={
                bloque
                  ? "inline-flex h-9 items-center gap-2 rounded-lg bg-ok-strong px-3.5 text-[13px] font-semibold text-white hover:opacity-90"
                  : "inline-flex h-9 items-center gap-2 rounded-lg border border-danger/30 px-3.5 text-[13px] font-semibold text-danger hover:bg-danger/5"
              }
            >
              {bloque ? <IconShield className="h-4 w-4" /> : <IconBan className="h-4 w-4" />}
              {bloque ? "Débloquer" : "Bloquer"}
            </button>
          </div>
        </div>
      </Panel>

      {/* KPI du dev */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi label="Applications" icon={<IconLayers />} accent="violet" value={nf(r.nbApplications)} />
        <Kpi label="Clés actives" icon={<IconKey />} value={nf(r.nbClesActives)} />
        <Kpi label="Requêtes (mois)" icon={<IconActivity />} value={nf(r.consoMois)} foot={r.illimite ? "quota illimité" : `quota ${nf(r.quota)}`} />
        <Kpi label="Erreurs (mois)" icon={<IconShield />} accent={r.nbErreursMois > 0 ? "danger" : "ok"} value={nf(r.nbErreursMois)} />
        <Kpi label="T. réponse moyen" icon={<IconClock />} value={r.tempsReponseMoyenMs != null ? `${Math.round(r.tempsReponseMoyenMs)} ms` : "—"} />
      </div>

      {/* Consommation */}
      <Panel title="Consommation du quota">
        <ConsoBar pct={r.pctConso} illimite={r.illimite} />
      </Panel>

      {/* Applications (accordéon) + leurs clés */}
      <Panel title="Applications & clés API" subtitle={`${data.applications.length} application(s) · ${data.cles.length} clé(s)`} bodyClassName="p-0">
        {data.applications.length === 0 && clesOrphelines.length === 0 ? (
          <EmptyLine>Aucune application pour ce développeur.</EmptyLine>
        ) : (
          <div className="divide-y divide-line">
            {data.applications.map((app) => {
              const cles = clesParApp.get(app.id) ?? [];
              const ouvert = ouverts.has(app.id);
              return (
                <div key={app.id}>
                  <button onClick={() => toggleApp(app.id)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-subtle/50">
                    {ouvert ? <IconChevronDown className="h-4 w-4 flex-none text-muted" /> : <IconChevronRight className="h-4 w-4 flex-none text-muted" />}
                    <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-[#7C3AED] text-white [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-2"><IconLayers /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-ink">{app.nom}</span>
                      <span className="block text-[11.5px] text-muted">v{app.numeroVersion} · {etat(app.cycleVie)}</span>
                    </span>
                    <span className="flex-none rounded-full bg-tint px-2.5 py-0.5 text-[11px] font-semibold text-brand">{cles.length} clé(s)</span>
                  </button>
                  {ouvert && (
                    <div className="bg-subtle/30 px-5 pb-4 pt-1">
                      {cles.length === 0 ? (
                        <p className="py-3 text-[12.5px] text-muted">Aucune clé pour cette application.</p>
                      ) : (
                        <TableCles cles={cles} onRevoke={(cle) =>
                          setConfirm({
                            titre: "Révoquer la clé",
                            message: `Révoquer définitivement la clé « ${cle.nom} » ? Les requêtes l'utilisant échoueront aussitôt.`,
                            danger: true,
                            libelle: "Révoquer",
                            onOk: () => adminRevokeKey(cle.id),
                          })
                        } />
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {clesOrphelines.length > 0 && (
              <div className="px-5 py-4">
                <div className="mb-2 text-[12.5px] font-semibold text-muted">Autres clés (hors application)</div>
                <TableCles cles={clesOrphelines} onRevoke={(cle) =>
                  setConfirm({
                    titre: "Révoquer la clé",
                    message: `Révoquer définitivement la clé « ${cle.nom} » ?`,
                    danger: true,
                    libelle: "Révoquer",
                    onOk: () => adminRevokeKey(cle.id),
                  })
                } />
              </div>
            )}
          </div>
        )}
      </Panel>

      {/* Toast */}
      {toast && (
        <div className={cn("fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 text-[13px]", toast.ok ? "border-ok/30 bg-ok-tint text-ok-strong" : "border-danger/30 bg-surface text-danger")}>
          {toast.texte}
        </div>
      )}

      {/* Modale de confirmation */}
      {confirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-night/50 p-4" onClick={() => !busy && setConfirm(null)}>
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <span className={cn("grid h-11 w-11 flex-none place-items-center rounded-full text-white shadow-sm [&_svg]:h-5 [&_svg]:w-5 [&_svg]:stroke-2", confirm.danger ? "bg-danger" : "bg-brand")}>
                {confirm.danger ? <IconBan /> : <IconCheck />}
              </span>
              <div>
                <h3 className="text-[16px] font-bold text-ink">{confirm.titre}</h3>
                <p className="mt-1 text-[13px] text-muted">{confirm.message}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button disabled={busy} onClick={() => setConfirm(null)} className="rounded-lg border border-line px-4 py-2 text-[13px] font-medium text-body hover:bg-subtle disabled:opacity-50">
                Annuler
              </button>
              <button
                disabled={busy}
                onClick={() => executer(confirm.onOk, `${confirm.libelle} : effectué.`)}
                className={cn("rounded-lg px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-50", confirm.danger ? "bg-danger hover:opacity-90" : "bg-brand hover:bg-brand-hover")}
              >
                {busy ? "…" : confirm.libelle}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TableCles({ cles, onRevoke }: { cles: AdminDeveloperDetail["cles"]; onRevoke: (cle: AdminDeveloperDetail["cles"][number]) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full min-w-[620px] text-left">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-wide text-muted">
            <th className="px-4 py-2.5 font-medium">Nom</th>
            <th className="px-4 py-2.5 font-medium">Statut</th>
            <th className="px-4 py-2.5 font-medium">Créée le</th>
            <th className="px-4 py-2.5 font-medium">Dernière utilisation</th>
            <th className="px-4 py-2.5 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {cles.map((c) => {
            const active = c.status === "ACTIVE";
            return (
              <tr key={c.id} className="border-b border-line/70 text-[13px] last:border-0">
                <td className="px-4 py-2.5 font-medium text-ink">{c.nom}</td>
                <td className="px-4 py-2.5">
                  <span className={active ? "inline-flex items-center gap-1.5 rounded-full border border-ok/40 bg-ok-tint px-2.5 py-0.5 text-[11px] font-semibold text-ok-strong" : "inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-muted"}>
                    {active ? "Active" : "Révoquée"}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-muted">{dateFr(c.createdAt)}</td>
                <td className="px-4 py-2.5 text-muted">{dateFr(c.lastUsedAt)}</td>
                <td className="px-4 py-2.5 text-right">
                  {active ? (
                    <button onClick={() => onRevoke(c)} className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 px-3 py-1.5 text-[12.5px] font-semibold text-danger hover:bg-danger/5">
                      <IconLock className="h-3.5 w-3.5" /> Révoquer
                    </button>
                  ) : (
                    <span className="text-[12px] text-muted">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
