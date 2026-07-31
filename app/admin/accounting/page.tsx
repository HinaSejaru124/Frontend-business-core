"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  adminBilling,
  adminDevelopers,
  adminTransactions,
  adminRevenueTimeseries,
  type AdminBillingSummary,
  type AdminDeveloperRow,
  type AdminTransactionRow,
  type AdminTimeseriesPoint,
  type AdminPeriode,
} from "@/lib/api";
import { LoadingBlock } from "@/components/Feedback";
import { PlanBadge, StatutBadge, ConsoBar } from "@/components/admin-ui";
import { Kpi, Panel, BarList, EmptyLine, LoadError, nf, money, type BarItem } from "@/components/admin-kit";
import DonutChart from "@/components/DonutChart";
import LineChart from "@/components/LineChart";
import { IconWallet, IconTrendUp, IconUsers, IconRefresh, IconDownload, IconChart, IconInvoice, IconSearch } from "@/components/icons";

const PERIODES: { v: AdminPeriode; l: string }[] = [
  { v: "JOUR", l: "Jour" },
  { v: "SEMAINE", l: "Semaine" },
  { v: "MOIS", l: "Mois" },
  { v: "ANNEE", l: "Année" },
];

const ONGLETS: { l: string; statut: string | null }[] = [
  { l: "Tous", statut: null },
  { l: "En attente", statut: "EN_ATTENTE" },
  { l: "Réussis", statut: "CONFIRME" },
  { l: "Échoués", statut: "REFUSE" },
];

function telecharger(nom: string, contenu: string) {
  const blob = new Blob([contenu], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  a.click();
  URL.revokeObjectURL(url);
}

function dateFr(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "—";
  }
}

function statutBadge(s: string) {
  if (s === "CONFIRME") return "border-ok/40 bg-ok-tint text-ok-strong";
  if (s === "EN_ATTENTE") return "border-[#F59E0B]/40 bg-[#FFF7E8] text-[#B45309]";
  return "border-danger/30 bg-danger/5 text-danger";
}
function statutLabel(s: string) {
  return s === "CONFIRME" ? "Réussi" : s === "EN_ATTENTE" ? "En attente" : "Échoué";
}

export default function AdminAccounting() {
  const [bill, setBill] = useState<AdminBillingSummary | null>(null);
  const [devs, setDevs] = useState<AdminDeveloperRow[] | null>(null);
  const [tx, setTx] = useState<AdminTransactionRow[] | null>(null);
  const [serie, setSerie] = useState<AdminTimeseriesPoint[] | null>(null);
  const [err, setErr] = useState(false);
  const [periode, setPeriode] = useState<AdminPeriode>("MOIS");
  const [onglet, setOnglet] = useState(0);
  const [rechercheTx, setRechercheTx] = useState("");
  const [busy, setBusy] = useState(false);

  const charger = useCallback(() => {
    setErr(false);
    setBusy(true);
    Promise.all([adminBilling(), adminDevelopers(), adminTransactions()])
      .then(([b, d, t]) => {
        setBill(b);
        setDevs(d);
        setTx(t);
      })
      .catch(() => setErr(true))
      .finally(() => setBusy(false));
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  useEffect(() => {
    let vivant = true;
    adminRevenueTimeseries(periode)
      .then((s) => vivant && setSerie(s))
      .catch(() => vivant && setSerie([]));
    return () => {
      vivant = false;
    };
  }, [periode]);

  const prixParPlan = useMemo(() => {
    const m = new Map<string, number>();
    bill?.plans.forEach((p) => m.set(p.code, p.prixMensuel));
    return m;
  }, [bill]);

  const devsRevenu = useMemo(
    () => (devs ?? []).map((d) => ({ ...d, revenu: prixParPlan.get(d.plan) ?? 0 })).sort((a, b) => b.revenu - a.revenu),
    [devs, prixParPlan]
  );

  const topRevenus: BarItem[] = useMemo(
    () => devsRevenu.filter((d) => d.revenu > 0).slice(0, 5).map((d) => ({ key: d.id, label: d.email, value: d.revenu })),
    [devsRevenu]
  );

  const txFiltrees = useMemo(() => {
    const st = ONGLETS[onglet].statut;
    const q = rechercheTx.trim().toLowerCase();
    return (tx ?? []).filter((t) => {
      if (st && t.statut !== st) return false;
      if (q && !t.developerEmail.toLowerCase().includes(q) && !(t.paymentReference ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tx, onglet, rechercheTx]);

  const compteParStatut = useMemo(() => {
    const c: Record<string, number> = { CONFIRME: 0, EN_ATTENTE: 0, REFUSE: 0 };
    for (const t of tx ?? []) c[t.statut] = (c[t.statut] ?? 0) + 1;
    return c;
  }, [tx]);

  const seriePoints = useMemo(() => (serie ?? []).map((p) => ({ jour: p.label, total: p.total })), [serie]);

  function exporterRevenus() {
    if (!bill) return;
    const head = ["email", "forfait", "ca_theorique_mensuel", "devise"];
    const lignes = devsRevenu.map((d) => [d.email, d.plan, d.revenu, bill.devise].join(","));
    telecharger("revenus-par-developpeur.csv", [head.join(","), ...lignes].join("\n"));
  }

  function exporterBilan() {
    if (!bill) return;
    const mois = new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    const confirmees = (tx ?? []).filter((t) => t.statut === "CONFIRME").length;
    const l = [
      `Bilan comptable - ${mois}`,
      "",
      `CA theorique mensuel;${bill.caTheoriqueMensuelTotal};${bill.devise}`,
      `Encaisse reel (mois);${bill.encaisseReel};${bill.devise}`,
      `Transactions confirmees;${confirmees}`,
      "",
      "Forfait;Prix;Abonnes;CA theorique",
      ...bill.plans.map((p) => `${p.code};${p.prixMensuel};${p.nbAbonnes};${p.caTheoriqueMensuel}`),
    ];
    telecharger(`bilan-${mois.replace(/\s/g, "-")}.csv`, l.join("\n"));
  }

  function exporterRapport() {
    const head = ["date", "developpeur", "de", "vers", "montant", "devise", "statut", "reference"];
    const lignes = (tx ?? []).map((t) =>
      [t.createdAt ?? "", t.developerEmail, t.planFrom, t.planTo, t.montant, t.devise, t.statut, t.paymentReference ?? ""].join(";")
    );
    telecharger("rapport-detaille-transactions.csv", [head.join(";"), ...lignes].join("\n"));
  }

  if (err) return <LoadError>Impossible de charger les données de facturation.</LoadError>;
  if (!bill || !devs || !tx)
    return (
      <div className="rounded-xl border border-line bg-white p-6">
        <LoadingBlock lines={5} />
      </div>
    );

  const abonnements = bill.plans.reduce((s, p) => s + p.nbAbonnes, 0);
  const caSlices = bill.plans.filter((p) => p.caTheoriqueMensuel > 0).map((p) => ({ label: p.code, value: p.caTheoriqueMensuel }));
  const recouvrement = bill.caTheoriqueMensuelTotal > 0 ? (bill.encaisseReel / bill.caTheoriqueMensuelTotal) * 100 : 0;
  const revenuSerie = (serie ?? []).reduce((s, p) => s + p.total, 0);

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* Barre d'actions */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-[13px] font-medium text-ink">
          Comptabilité · <span className="capitalize text-muted">{new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={charger} disabled={busy} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3.5 text-[13px] font-medium text-body hover:bg-subtle disabled:opacity-50">
            <IconRefresh className={busy ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Actualiser
          </button>
          <button onClick={exporterRevenus} className="inline-flex h-9 items-center gap-2 rounded-lg bg-ok-strong px-3.5 text-[13px] font-semibold text-white hover:opacity-90">
            <IconDownload className="h-4 w-4" /> Exporter
          </button>
        </div>
      </div>

      {/* KPI globaux, puis UNE tuile par forfait réellement existant.
          Les trois tuiles Free/Pro/Enterprise etaient ecrites en dur : un forfait cree par
          l'administrateur n'apparaissait nulle part, et un forfait supprime aurait laisse une tuile
          vide. Le catalogue etant modifiable a tout moment, cette zone se derive du catalogue. */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Kpi label="Total encaissé (mois)" icon={<IconWallet />} accent="ok" value={nf(bill.encaisseReel)} foot={bill.devise} />
        <Kpi label="CA théorique (mois)" icon={<IconTrendUp />} value={nf(bill.caTheoriqueMensuelTotal)} foot={bill.devise} />
        <Kpi label="Abonnements actifs" icon={<IconUsers />} value={nf(abonnements)} foot="tous forfaits" />
      </div>

      <Panel
        title="Revenus par forfait"
        subtitle={`${bill.plans.length} forfait${bill.plans.length > 1 ? "s" : ""} au catalogue — mis à jour automatiquement à chaque ajout ou suppression.`}
      >
        {bill.plans.length === 0 ? (
          <p className="text-sm text-muted">Aucun forfait au catalogue.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...bill.plans]
              .sort((a, b) => b.caTheoriqueMensuel - a.caTheoriqueMensuel)
              .map((p) => (
                <Kpi
                  key={p.code}
                  label={`Revenus ${p.code}`}
                  icon={<IconChart />}
                  accent={p.caTheoriqueMensuel > 0 ? "ok" : undefined}
                  value={nf(p.caTheoriqueMensuel)}
                  foot={`${bill.devise} · ${nf(p.nbAbonnes)} abonné${p.nbAbonnes > 1 ? "s" : ""}`}
                />
              ))}
          </div>
        )}
      </Panel>

      {/* Courbe revenus · Donut CA · Top revenus */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Panel
          className="lg:col-span-5"
          title="Évolution des revenus"
          right={
            <div className="inline-flex rounded-lg border border-line p-0.5">
              {PERIODES.map((p) => (
                <button key={p.v} onClick={() => setPeriode(p.v)} className={periode === p.v ? "rounded-md bg-ok-strong px-2.5 py-1 text-[12px] font-semibold text-white" : "px-2.5 py-1 text-[12px] text-muted hover:text-ink"}>
                  {p.l}
                </button>
              ))}
            </div>
          }
        >
          {serie === null ? (
            <div className="h-[200px]"><LoadingBlock lines={4} /></div>
          ) : seriePoints.some((p) => p.total > 0) ? (
            <LineChart points={seriePoints} height={200} />
          ) : (
            <div className="grid h-[200px] place-items-center text-center text-[13px] text-muted">
              Aucun encaissement confirmé sur cette période.
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-[12.5px]">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ok" /> Encaissé (période) · <b className="text-ink">{money(revenuSerie, bill.devise)}</b></span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand" /> CA théorique · <b className="text-ink">{money(bill.caTheoriqueMensuelTotal, bill.devise)}</b></span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted" /> Recouvrement · <b className="text-ink">{recouvrement.toFixed(0)} %</b></span>
          </div>
        </Panel>

        <Panel className="lg:col-span-4" title="Répartition du CA par forfait">
          {caSlices.length === 0 ? <EmptyLine>Aucun revenu facturé.</EmptyLine> : <DonutChart slices={caSlices} unit={bill.devise} />}
        </Panel>

        <Panel className="lg:col-span-3" title="Top développeurs par revenus" subtitle="CA théorique / mois">
          <BarList items={topRevenus} color="#0E9F6E" unit={(n) => nf(n)} />
        </Panel>
      </div>

      {/* Achats de forfaits — pleine largeur, transactions RÉELLES du kernel */}
      <Panel bodyClassName="p-0" title="Achats de forfaits"
        subtitle="Transactions réelles via la passerelle Mobile Money (Kernel · MyCoolPay).">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line p-4">
          <div className="relative min-w-[220px] flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={rechercheTx}
              onChange={(e) => setRechercheTx(e.target.value)}
              placeholder="Rechercher un développeur ou une référence…"
              className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-[13px] text-body outline-none focus:border-brand"
            />
          </div>
          <div className="flex gap-1">
            {ONGLETS.map((o, i) => (
              <button key={o.l} onClick={() => setOnglet(i)}
                className={i === onglet ? "rounded-lg bg-brand px-3 py-1.5 text-[12.5px] font-semibold text-white" : "rounded-lg border border-line px-3 py-1.5 text-[12.5px] text-muted hover:text-ink"}>
                {o.l}
                {o.statut && <span className="ml-1.5 opacity-70">{compteParStatut[o.statut] ?? 0}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] text-left">
            <thead>
              <tr className="border-b border-line text-[11.5px] uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-medium">Développeur</th>
                <th className="px-4 py-3 font-medium">Changement de forfait</th>
                <th className="px-4 py-3 text-right font-medium">Montant</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Référence paiement</th>
              </tr>
            </thead>
            <tbody>
              {txFiltrees.length === 0 && (
                <tr><td colSpan={6}><EmptyLine>Aucune transaction réelle {ONGLETS[onglet].statut ? "dans ce statut" : ""} pour l&apos;instant.</EmptyLine></td></tr>
              )}
              {txFiltrees.map((t) => (
                <tr key={t.id} className="border-b border-line/70 text-[13px] last:border-0 hover:bg-subtle/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand font-mono text-[11px] font-bold text-white">{t.developerEmail.charAt(0).toUpperCase()}</span>
                      <span className="truncate font-medium text-ink" title={t.developerEmail}>{t.developerEmail}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="text-[12px] text-muted">{t.planFrom}</span>
                      <span className="text-muted">→</span>
                      <PlanBadge plan={t.planTo} />
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-ink">{nf(t.montant)} <span className="text-[11px] font-normal text-muted">{t.devise}</span></td>
                  <td className="px-4 py-3 text-muted">{dateFr(t.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statutBadge(t.statut)}`}>{statutLabel(t.statut)}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-muted"><span className="block max-w-[220px] truncate" title={t.paymentReference ?? ""}>{t.paymentReference ?? "—"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line px-4 py-2.5 text-[11.5px] text-muted">
          <b>En attente</b> : paiement lancé, code Mobile Money non encore validé sur le téléphone · <b>Réussi</b> : encaissé par l&apos;API de paiement · <b>Échoué</b> : annulé/refusé. Le statut provient directement de la passerelle Kernel.
        </div>
      </Panel>

      {/* Revenus par développeur — pleine largeur */}
      <div className="grid gap-5">
        <Panel bodyClassName="p-0" title="Revenus par développeur" subtitle="CA théorique selon le forfait">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead>
                <tr className="border-b border-line text-[11.5px] uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-medium">Développeur</th>
                  <th className="px-4 py-3 font-medium">Forfait</th>
                  <th className="px-4 py-3 font-medium">Conso.</th>
                  <th className="px-4 py-3 text-right font-medium">CA théorique</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody>
                {devsRevenu.length === 0 && <tr><td colSpan={5}><EmptyLine>Aucun développeur.</EmptyLine></td></tr>}
                {devsRevenu.slice(0, 8).map((d) => (
                  <tr key={d.id} className="border-b border-line/70 text-[13px] last:border-0 hover:bg-subtle/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand font-mono text-[11px] font-bold text-white">{d.email.charAt(0).toUpperCase()}</span>
                        <span className="truncate font-medium text-ink" title={d.email}>{d.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><PlanBadge plan={d.plan} /></td>
                    <td className="px-4 py-3"><ConsoBar pct={d.pctConso} illimite={d.illimite} /></td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-ink">{nf(d.revenu)}</td>
                    <td className="px-4 py-3"><StatutBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      {/* Actions rapides */}
      <Panel title="Actions rapides">
        <div className="grid gap-3 sm:grid-cols-3">
          <ActionCard icon={<IconDownload className="h-4 w-4" />} titre="Exporter les revenus" sous="CSV · par développeur" onClick={exporterRevenus} />
          <ActionCard icon={<IconChart className="h-4 w-4" />} titre="Bilan du mois" sous="CSV · synthèse comptable" onClick={exporterBilan} />
          <ActionCard icon={<IconInvoice className="h-4 w-4" />} titre="Rapport détaillé" sous="CSV · toutes transactions" onClick={exporterRapport} />
        </div>
      </Panel>
    </div>
  );
}

function ActionCard({ icon, titre, sous, onClick }: { icon: React.ReactNode; titre: string; sous: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 text-left hover:border-ok/40 hover:bg-ok-tint/40">
      <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-ok-strong text-white [&_svg]:stroke-2">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold text-ink">{titre}</span>
        <span className="block text-[11.5px] text-muted">{sous}</span>
      </span>
    </button>
  );
}
