"use client";

import { pourcent } from "@/lib/format";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  adminOverview,
  adminBilling,
  adminDevelopers,
  adminRequestsTimeseries,
  adminTopApplications,
  adminActivity,
  type AdminOverview,
  type AdminBillingSummary,
  type AdminDeveloperRow,
  type AdminTimeseriesPoint,
  type AdminTopApp,
  type AdminActivityItem,
  type AdminPeriode,
} from "@/lib/api";
import DonutChart from "@/components/DonutChart";
import AdminGuide from "@/components/AdminGuide";
import LineChart from "@/components/LineChart";
import { LoadingBlock } from "@/components/Feedback";
import {
  Kpi,
  Panel,
  BarList,
  StackedBar,
  EmptyLine,
  LoadError,
  nf,
  money,
  type BarItem,
} from "@/components/admin-kit";
import {
  IconUsers,
  IconLayers,
  IconKey,
  IconActivity,
  IconWallet,
  IconTrendUp,
  IconShield,
  IconChevronRight,
} from "@/components/icons";

type State = {
  s: "loading" | "error" | "ok";
  ov: AdminOverview | null;
  bill: AdminBillingSummary | null;
  devs: AdminDeveloperRow[];
  activity: AdminActivityItem[];
};

const PERIODES: { v: AdminPeriode; l: string }[] = [
  { v: "JOUR", l: "Jour" },
  { v: "SEMAINE", l: "Semaine" },
  { v: "MOIS", l: "Mois" },
  { v: "ANNEE", l: "Année" },
];

function tempsRelatif(iso: string | null): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  const diff = Date.now() - t;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.floor(h / 24);
  if (j < 30) return `il y a ${j} j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export default function AdminDashboard() {
  const [d, setD] = useState<State>({ s: "loading", ov: null, bill: null, devs: [], activity: [] });
  const [periode, setPeriode] = useState<AdminPeriode>("MOIS");
  const [serie, setSerie] = useState<AdminTimeseriesPoint[] | null>(null);
  const [topApps, setTopApps] = useState<AdminTopApp[] | null>(null);
  const [chargePeriode, setChargePeriode] = useState(false);

  // Chargement de base (une fois).
  useEffect(() => {
    let vivant = true;
    Promise.all([adminOverview(), adminBilling(), adminDevelopers(), adminActivity(12)])
      .then(([ov, bill, devs, activity]) => vivant && setD({ s: "ok", ov, bill, devs, activity }))
      .catch(() => vivant && setD((x) => ({ ...x, s: "error" })));
    return () => {
      vivant = false;
    };
  }, []);

  // Données dépendantes de la période (graphe + top applications) — se rechargent au clic.
  useEffect(() => {
    let vivant = true;
    setChargePeriode(true);
    Promise.all([adminRequestsTimeseries(periode), adminTopApplications(periode, 5)])
      .then(([s, t]) => {
        if (!vivant) return;
        setSerie(s);
        setTopApps(t);
      })
      .catch(() => vivant && (setSerie([]), setTopApps([])))
      .finally(() => vivant && setChargePeriode(false));
    return () => {
      vivant = false;
    };
  }, [periode]);

  const ov = d.ov;
  const bill = d.bill;
  const totalReq = ov ? ov.requetesBusinessCore + ov.requetesKernelCore : 0;
  const errorRate = ov && totalReq > 0 ? (ov.nbErreursMois / totalReq) * 100 : 0;

  const topDevs: BarItem[] = useMemo(
    () =>
      [...d.devs]
        .filter((x) => x.consoMois > 0)
        .sort((a, b) => b.consoMois - a.consoMois)
        .slice(0, 5)
        .map((x) => ({ key: x.id, label: x.email, value: x.consoMois })),
    [d.devs]
  );

  const topAppsItems: BarItem[] = useMemo(
    () => (topApps ?? []).map((a) => ({ key: a.id, label: a.nom, value: a.requetes, sub: a.developerEmail })),
    [topApps]
  );

  // La courbe trace la consommation FACTURABLE : c'est la seule grandeur comparable a ce que voit
  // chaque developpeur sur son tableau de bord. Le total brut (navigation console + appels internes
  // compris) reste affiche en legende, pour transparence, mais ne pilote plus le graphique.
  const seriePoints = useMemo(() => (serie ?? []).map((p) => ({ jour: p.label, total: p.facturables })), [serie]);
  const serieTotal = useMemo(() => (serie ?? []).reduce((s, p) => s + p.total, 0), [serie]);
  const serieFact = useMemo(() => (serie ?? []).reduce((s, p) => s + p.facturables, 0), [serie]);
  const serieErr = useMemo(() => (serie ?? []).reduce((s, p) => s + p.erreurs, 0), [serie]);

  const nouveauxDevsMois = useMemo(() => {
    const now = new Date();
    return d.devs.filter((x) => {
      const c = new Date(x.createdAt);
      return c.getUTCFullYear() === now.getUTCFullYear() && c.getUTCMonth() === now.getUTCMonth();
    }).length;
  }, [d.devs]);

  const alertes = useMemo(() => {
    const a: { ton: "danger" | "warn" | "info"; titre: string; detail: string }[] = [];
    if (ov) {
      if (errorRate > 1) a.push({ ton: "danger", titre: "Taux d'erreur élevé", detail: `${pourcent(errorRate / 100, 2)} ce mois · seuil 1 %` });
      if (ov.nbDeveloppeursBloques > 0) a.push({ ton: "warn", titre: "Développeurs bloqués", detail: `${ov.nbDeveloppeursBloques} compte(s) suspendu(s)` });
    }
    if (bill && bill.encaisseReel < bill.caTheoriqueMensuelTotal)
      a.push({ ton: "info", titre: "Recouvrement incomplet", detail: `${money(bill.caTheoriqueMensuelTotal - bill.encaisseReel, bill.devise)} non encaissés` });
    return a;
  }, [ov, bill, errorRate]);

  if (d.s === "loading")
    return (
      <div className="rounded-xl border border-line bg-surface p-6">
        <LoadingBlock lines={5} />
      </div>
    );
  if (d.s === "error" || !ov || !bill) return <LoadError>Impossible de charger les statistiques de la plateforme.</LoadError>;

  const planSlices = ov.repartitionPlans.map((p) => ({ label: p.plan, value: p.nombre }));

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* En-tête : titre + accès au guide de lecture du tableau de bord. */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-ink">Vue d&apos;ensemble de la plateforme</h1>
          <p className="mt-0.5 text-[13px] text-muted">
            Consommation, facturation et santé du service, tous développeurs confondus.
          </p>
        </div>
        <AdminGuide />
      </div>

      {/* ── 7 tuiles KPI ── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <Kpi label="Développeurs" icon={<IconUsers />} value={nf(ov.nbDeveloppeurs)} foot={`Dont bloqués : ${ov.nbDeveloppeursBloques}`} />
        <Kpi label="Applications" icon={<IconLayers />} accent="violet" value={nf(ov.nbEntreprises)} foot="instances déployées" />
        <Kpi label="Clés API actives" icon={<IconKey />} value={nf(ov.nbClesActives)} foot={`${nf(ov.nbClesRevoquees)} révoquée(s)`} />
        <Kpi label="Requêtes facturables" icon={<IconActivity />} value={nf(totalReq)} foot="consommation des applications" />
        <Kpi label="CA théorique (mois)" icon={<IconTrendUp />} value={nf(bill.caTheoriqueMensuelTotal)} foot={bill.devise} />
        <Kpi label="Encaissé réel (mois)" icon={<IconWallet />} accent="ok" value={nf(bill.encaisseReel)} foot={bill.devise} />
        <Kpi label="Taux d'erreur" icon={<IconShield />} accent={errorRate > 1 ? "danger" : "ok"} value={pourcent(errorRate / 100, 2)} foot={`${nf(ov.nbErreursMois)} erreur(s)`} />
      </div>

      {/* ── Courbe · Forfaits · Top devs ── */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Panel
          className="lg:col-span-5"
          title="Évolution des requêtes de la plateforme"
          right={
            <div className="inline-flex rounded-lg border border-line p-0.5">
              {PERIODES.map((p) => (
                <button
                  key={p.v}
                  onClick={() => setPeriode(p.v)}
                  className={
                    periode === p.v
                      ? "rounded-md bg-brand px-2.5 py-1 text-[12px] font-semibold text-white"
                      : "px-2.5 py-1 text-[12px] text-muted hover:text-ink"
                  }
                >
                  {p.l}
                </button>
              ))}
            </div>
          }
        >
          <div className={chargePeriode ? "opacity-50 transition-opacity" : "transition-opacity"}>
            {serie === null ? (
              <div className="h-[200px]"><LoadingBlock lines={4} /></div>
            ) : seriePoints.some((p) => p.total > 0) ? (
              <LineChart points={seriePoints} height={200} />
            ) : (
              <div className="grid h-[200px] place-items-center text-center text-[13px] text-muted">
                Aucune requête sur cette période.
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-[12.5px]">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand" /> Total · <b className="text-ink">{nf(serieTotal)}</b></span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ok" /> Facturables · <b className="text-ink">{nf(serieFact)}</b></span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-danger" /> Erreurs · <b className="text-ink">{nf(serieErr)}</b></span>
          </div>
        </Panel>

        <Panel className="lg:col-span-4" title="Répartition des forfaits">
          <DonutChart slices={planSlices} unit="développeurs" />
        </Panel>

        <Panel className="lg:col-span-3" title="Top développeurs" subtitle="Par requêtes ce mois">
          <BarList items={topDevs} />
          <Link href="/admin/developers" className="mt-5 flex w-full items-center justify-center gap-1 rounded-lg border border-line py-2 text-[12.5px] font-medium text-brand hover:bg-tint">
            Voir tous les développeurs <IconChevronRight className="h-3.5 w-3.5" />
          </Link>
        </Panel>
      </div>

      {/* ── Top applications · Croissance · Activité ── */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="Top applications par requêtes" subtitle="Sur la période sélectionnée">
          {topApps === null ? <LoadingBlock lines={3} /> : <BarList items={topAppsItems} color="#059669" />}
        </Panel>

        <Panel title="Croissance" subtitle="Ce mois-ci">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-line p-4">
              <div className="text-[12.5px] text-muted">Nouveaux développeurs</div>
              <div className="mt-1 text-[24px] font-bold text-ok-strong tabular-nums">+{nf(nouveauxDevsMois)}</div>
              <div className="mt-1 text-[11.5px] text-muted">créés ce mois</div>
            </div>
            <div className="rounded-lg border border-line p-4">
              <div className="text-[12.5px] text-muted">Applications</div>
              <div className="mt-1 text-[24px] font-bold text-ink tabular-nums">{nf(ov.nbEntreprises)}</div>
              <div className="mt-1 text-[11.5px] text-muted">au total</div>
            </div>
          </div>
        </Panel>

        <Panel title="Activité récente">
          {d.activity.length === 0 ? (
            <EmptyLine>Aucune activité récente.</EmptyLine>
          ) : (
            <ul className="space-y-3">
              {d.activity.slice(0, 6).map((a, i) => {
                const rouge = a.type === "KEY_REVOKED";
                const vert = a.type === "DEVELOPER";
                const pastille = rouge ? "bg-danger" : vert ? "bg-ok-strong" : "bg-brand";
                return (
                  <li key={i} className="flex items-start gap-3">
                    <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${pastille}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-ink">{a.label}</div>
                      <div className="truncate text-[12px] text-muted" title={a.detail}>{a.detail}</div>
                    </div>
                    <span className="flex-none text-[11.5px] text-muted">{tempsRelatif(a.at)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      {/* ── Alertes · Répartition par catégorie ── */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="Alertes et anomalies" className="lg:col-span-1">
          {alertes.length === 0 ? (
            <EmptyLine>Aucune anomalie détectée.</EmptyLine>
          ) : (
            <div className="space-y-2.5">
              {alertes.map((a) => {
                const st =
                  a.ton === "danger"
                    ? "border-danger/30 bg-danger/5 text-danger"
                    : a.ton === "warn"
                      ? "border-warn/40 bg-warn-tint text-warn"
                      : "border-brand/25 bg-tint text-brand";
                return (
                  <div key={a.titre} className={`rounded-lg border-l-2 px-3.5 py-2.5 ${st}`}>
                    <div className="text-[13px] font-semibold">{a.titre}</div>
                    <div className="mt-0.5 text-[12px] opacity-90">{a.detail}</div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel title="Répartition des requêtes par catégorie" className="lg:col-span-2">
          <StackedBar
            parts={[
              { label: "API Business Core (facturable)", value: ov.requetesBusinessCore, color: "#2563EB" },
              { label: "Kernel Core (non facturable)", value: ov.requetesKernelCore, color: "#059669" },
            ]}
          />
          <div className="mt-4 flex justify-end border-t border-line pt-3 text-[12.5px] text-muted">
            Total&nbsp;<b className="ml-1 text-ink">{nf(totalReq)}</b>
          </div>
        </Panel>
      </div>

      <p className="pt-1 text-center text-[12px] text-muted">© {new Date().getFullYear()} Business Core · Poste de pilotage plateforme</p>
    </div>
  );
}
