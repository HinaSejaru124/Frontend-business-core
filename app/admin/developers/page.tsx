"use client";

import { pourcent } from "@/lib/format";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  adminOverview,
  adminBilling,
  adminDevelopers,
  type AdminOverview,
  type AdminBillingSummary,
  type AdminDeveloperRow,
} from "@/lib/api";
import { LoadingBlock } from "@/components/Feedback";
import { PlanBadge, StatutBadge, ConsoBar } from "@/components/admin-ui";
import { Kpi, Panel, Gauge, MiniBars, EmptyLine, LoadError, nf, money } from "@/components/admin-kit";
import DonutChart from "@/components/DonutChart";
import { IconUsers, IconShield, IconLock, IconActivity, IconWallet, IconDownload, IconSearch, IconSettings2 } from "@/components/icons";

const PAGE = 10;

function dateFr(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "—";
  }
}

export default function AdminDevelopersPage() {
  return (
    <Suspense fallback={<div className="rounded-xl border border-line bg-surface p-6"><LoadingBlock lines={5} /></div>}>
      <AdminDevelopers />
    </Suspense>
  );
}

function AdminDevelopers() {
  const params = useSearchParams();
  const [ov, setOv] = useState<AdminOverview | null>(null);
  const [bill, setBill] = useState<AdminBillingSummary | null>(null);
  const [rows, setRows] = useState<AdminDeveloperRow[] | null>(null);
  const [err, setErr] = useState(false);

  const [q, setQ] = useState("");
  const [forfait, setForfait] = useState("");
  const [statut, setStatut] = useState("");
  const [tri, setTri] = useState("recents");
  const [page, setPage] = useState(0);

  useEffect(() => {
    setQ(params.get("q") ?? "");
  }, [params]);

  useEffect(() => {
    let vivant = true;
    Promise.all([adminOverview(), adminBilling(), adminDevelopers()])
      .then(([o, b, d]) => {
        if (!vivant) return;
        setOv(o);
        setBill(b);
        setRows(d);
      })
      .catch(() => vivant && setErr(true));
    return () => {
      vivant = false;
    };
  }, []);

  const filtres = useMemo(() => {
    if (!rows) return [];
    const terme = q.trim().toLowerCase();
    let r = rows.filter((x) => {
      if (terme && !x.email.toLowerCase().includes(terme)) return false;
      if (forfait && x.plan !== forfait) return false;
      if (statut && x.status !== statut) return false;
      return true;
    });
    r = [...r].sort((a, b) => {
      switch (tri) {
        case "conso":
          return b.consoMois - a.consoMois;
        case "erreurs":
          return b.nbErreursMois - a.nbErreursMois;
        case "email":
          return a.email.localeCompare(b.email);
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
    return r;
  }, [rows, q, forfait, statut, tri]);

  useEffect(() => {
    setPage(0);
  }, [q, forfait, statut, tri]);

  // Blocs bas (dérivés réels)
  const conso = useMemo(() => {
    const src = (rows ?? []).filter((x) => !x.illimite);
    const moy = src.length ? src.reduce((s, x) => s + x.pctConso, 0) / src.length : 0;
    const sous50 = src.filter((x) => x.pctConso < 50).length;
    const entre = src.filter((x) => x.pctConso >= 50 && x.pctConso < 90).length;
    const haut = src.filter((x) => x.pctConso >= 90).length;
    return { moy, sous50, entre, haut };
  }, [rows]);

  const inscriptions = useMemo(() => {
    const jours = 30;
    const now = new Date();
    const buckets = new Array(jours).fill(0);
    const labels: string[] = [];
    for (let i = 0; i < jours; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - (jours - 1 - i));
      labels.push(d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }));
    }
    for (const r of rows ?? []) {
      const c = new Date(r.createdAt);
      const diff = Math.floor((now.getTime() - c.getTime()) / 86400000);
      const idx = jours - 1 - diff;
      if (idx >= 0 && idx < jours) buckets[idx]++;
    }
    return { buckets, labels };
  }, [rows]);

  function exporterCsv() {
    const head = ["email", "forfait", "statut", "inscrit_le", "applications", "cles_actives", "conso_pct", "erreurs_mois", "temps_reponse_ms"];
    const lignes = filtres.map((x) =>
      [x.email, x.plan, x.status, x.createdAt, x.nbApplications, x.nbClesActives, x.pctConso, x.nbErreursMois, x.tempsReponseMoyenMs ?? ""].join(",")
    );
    const blob = new Blob([[head.join(","), ...lignes].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "developpeurs.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (err) return <LoadError>Impossible de charger la liste des développeurs.</LoadError>;
  if (!rows || !ov || !bill)
    return (
      <div className="rounded-xl border border-line bg-surface p-6">
        <LoadingBlock lines={5} />
      </div>
    );

  const actifs = ov.nbDeveloppeurs - ov.nbDeveloppeursBloques;
  const pct = (n: number) => (ov.nbDeveloppeurs > 0 ? pourcent(n / ov.nbDeveloppeurs) : pourcent(0));
  const totalReq = ov.requetesBusinessCore + ov.requetesKernelCore;

  const nbPages = Math.max(1, Math.ceil(filtres.length / PAGE));
  const pageRows = filtres.slice(page * PAGE, page * PAGE + PAGE);
  const debut = filtres.length === 0 ? 0 : page * PAGE + 1;
  const fin = Math.min(filtres.length, page * PAGE + PAGE);
  const planSlices = ov.repartitionPlans.map((p) => ({ label: p.plan, value: p.nombre }));

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* ── 5 KPI ── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi label="Total développeurs" icon={<IconUsers className="h-4 w-4" />} value={nf(ov.nbDeveloppeurs)} foot="comptes enregistrés" />
        <Kpi label="Développeurs actifs" icon={<IconShield className="h-4 w-4" />} accent="ok" value={nf(actifs)} foot={`${pct(actifs)} du total`} />
        <Kpi label="Développeurs bloqués" icon={<IconLock className="h-4 w-4" />} accent="danger" value={nf(ov.nbDeveloppeursBloques)} foot={`${pct(ov.nbDeveloppeursBloques)} du total`} />
        <Kpi label="Requêtes (ce mois)" icon={<IconActivity className="h-4 w-4" />} value={nf(totalReq)} foot="toutes catégories" />
        <Kpi label="CA encaissé (ce mois)" icon={<IconWallet className="h-4 w-4" />} accent="ok" value={nf(bill.encaisseReel)} foot={bill.devise} />
      </div>

      {/* ── Tableau + filtres ── */}
      <Panel bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line p-4">
          <div className="relative min-w-[220px] flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher par email…"
              className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-[13px] text-body outline-none focus:border-brand"
            />
          </div>
          <Select value={forfait} onChange={setForfait} label="Forfait">
            <option value="">Tous les forfaits</option>
            <option value="FREE">FREE</option>
            <option value="PRO">PRO</option>
            <option value="ENTERPRISE">ENTERPRISE</option>
          </Select>
          <Select value={statut} onChange={setStatut} label="Statut">
            <option value="">Tous les statuts</option>
            <option value="ACTIVE">Actif</option>
            <option value="BLOCKED">Bloqué</option>
          </Select>
          <Select value={tri} onChange={setTri} label="Trier par">
            <option value="recents">Plus récents</option>
            <option value="conso">Consommation</option>
            <option value="erreurs">Erreurs</option>
            <option value="email">Email (A-Z)</option>
          </Select>
          <button
            onClick={exporterCsv}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-body hover:bg-subtle"
          >
            <IconDownload className="h-4 w-4" /> Exporter
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left">
            <thead>
              <tr className="border-b border-line text-[11.5px] uppercase tracking-wide text-muted">
                <th className="px-3 py-3 font-medium">Développeur</th>
                <th className="px-3 py-3 font-medium">Forfait</th>
                <th className="px-3 py-3 font-medium">Statut</th>
                <th className="px-3 py-3 font-medium">Inscrit le</th>
                <th className="px-3 py-3 text-right font-medium">Applications</th>
                <th className="px-3 py-3 text-right font-medium">Clés</th>
                <th className="px-3 py-3 font-medium">Consommation</th>
                <th className="px-3 py-3 text-right font-medium" title="Part des requêtes du mois en erreur">Erreurs</th>
                <th className="sticky right-0 bg-surface px-3 py-3 text-right font-medium"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={9}>
                    <EmptyLine>Aucun développeur ne correspond aux filtres.</EmptyLine>
                  </td>
                </tr>
              )}
              {pageRows.map((x) => {
                const errPct = x.consoMois > 0 ? (x.nbErreursMois / x.consoMois) * 100 : 0;
                return (
                  <tr key={x.id} className="border-b border-line/70 text-[13px] last:border-0 hover:bg-subtle/50">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-tint font-mono text-[12px] font-bold text-brand">
                          {x.email.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <Link href={`/admin/developers/${x.id}`} className="block truncate font-medium text-ink hover:text-accent hover:underline" title={x.email}>{x.email}</Link>
                          <div className="truncate font-mono text-[11px] text-muted">{x.id.slice(0, 8)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3"><PlanBadge plan={x.plan} /></td>
                    <td className="px-3 py-3"><StatutBadge status={x.status} /></td>
                    <td className="px-3 py-3 text-muted">{dateFr(x.createdAt)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-body">{nf(x.nbApplications)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-body">{nf(x.nbClesActives)}</td>
                    <td className="px-3 py-3"><ConsoBar pct={x.pctConso} illimite={x.illimite} /></td>
                    <td className={`px-3 py-3 text-right tabular-nums font-medium ${errPct > 1 ? "text-danger" : "text-ok-strong"}`}>
                      {pourcent(errPct / 100)}
                    </td>
                    <td className="sticky right-0 bg-surface px-3 py-3 text-right">
                      <Link
                        href={`/admin/developers/${x.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-brand-hover"
                      >
                        <IconSettings2 className="h-3.5 w-3.5" /> Gérer
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[12.5px] text-muted">
          <span>Affichage {debut} à {fin} sur {nf(filtres.length)} développeur(s)</span>
          <div className="flex items-center gap-1">
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-lg border border-line px-2.5 py-1 disabled:opacity-40 hover:bg-subtle"
            >
              ‹
            </button>
            {Array.from({ length: nbPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => setPage(i)}
                className={i === page ? "rounded-lg bg-brand px-3 py-1 font-semibold text-white" : "rounded-lg border border-line px-3 py-1 hover:bg-subtle"}
              >
                {i + 1}
              </button>
            ))}
            <button
              disabled={page >= nbPages - 1}
              onClick={() => setPage((p) => Math.min(nbPages - 1, p + 1))}
              className="rounded-lg border border-line px-2.5 py-1 disabled:opacity-40 hover:bg-subtle"
            >
              ›
            </button>
          </div>
        </div>
      </Panel>

      {/* ── 3 blocs bas ── */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="Répartition par forfait">
          <DonutChart slices={planSlices} unit="développeurs" />
        </Panel>

        <Panel title="Consommation globale" subtitle="Part du quota utilisée">
          <Gauge pct={conso.moy} />
          <div className="mt-5 space-y-2 text-[12.5px]">
            <Ligne couleur="#059669" label="Sous 50 %" n={conso.sous50} />
            <Ligne couleur="#F59E0B" label="Entre 50 % et 90 %" n={conso.entre} />
            <Ligne couleur="#DC2626" label="Au-dessus de 90 %" n={conso.haut} />
          </div>
        </Panel>

        <Panel title="Développeurs par inscription" subtitle="30 derniers jours">
          <MiniBars values={inscriptions.buckets} labels={inscriptions.labels} />
        </Panel>
      </div>
    </div>
  );
}

function Select({ value, onChange, label, children }: { value: string; onChange: (v: string) => void; label: string; children: React.ReactNode }) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 appearance-none rounded-lg border border-line bg-surface pl-3 pr-8 text-[13px] text-body outline-none focus:border-brand"
      >
        {children}
      </select>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth={1.6}>
        <path d="M6 9l6 6 6-6" />
      </svg>
    </label>
  );
}

function Ligne({ couleur, label, n }: { couleur: string; label: string; n: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: couleur }} />
      <span className="flex-1 text-body">{label}</span>
      <span className="font-semibold text-ink">{nf(n)} dev(s)</span>
    </div>
  );
}
