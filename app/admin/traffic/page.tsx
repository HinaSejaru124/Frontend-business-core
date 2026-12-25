"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  adminOverview,
  adminDevelopers,
  adminApplications,
  adminTrafic,
  type AdminOverview,
  type AdminDeveloperRow,
  type AdminApplicationGlobal,
  type AdminTraficRow,
} from "@/lib/api";
import { LoadingBlock } from "@/components/Feedback";
import LineChart from "@/components/LineChart";
import { Panel, EmptyLine, LoadError, nf } from "@/components/admin-kit";
import { IconActivity, IconShield, IconWallet, IconSearch, IconRefresh } from "@/components/icons";
import { pourcent } from "@/lib/format";
import { cn } from "@/lib/cn";

const PERIODES: { v: "1h" | "24h" | "7j" | "30j"; l: string }[] = [
  { v: "1h", l: "Dernière heure" },
  { v: "24h", l: "24 heures" },
  { v: "7j", l: "7 jours" },
  { v: "30j", l: "30 jours" },
];
const TAILLE = 30;

type Filtres = {
  dev: string;
  app: string;
  cat: "" | "BC" | "APP";
  statut: "" | "OK" | "ERREUR";
  periode: "1h" | "24h" | "7j" | "30j";
  q: string;
};

function horoFr(iso: string): string {
  try {
    return new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "—";
  }
}

export default function AdminTraffic() {
  const [ov, setOv] = useState<AdminOverview | null>(null);
  const [devs, setDevs] = useState<AdminDeveloperRow[]>([]);
  const [apps, setApps] = useState<AdminApplicationGlobal[]>([]);
  const [errInit, setErrInit] = useState(false);

  const [f, setF] = // Demarre sur la consommation facturable : c'est la grandeur qui fait foi (et celle que
  // voient les developpeurs). Le filtre reste modifiable pour inspecter tout le trafic.
  useState<Filtres>({ dev: "", app: "", cat: "BC", statut: "", periode: "24h", q: "" });
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<AdminTraficRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [chargeTable, setChargeTable] = useState(false);
  const [auto, setAuto] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    Promise.all([adminOverview(), adminDevelopers(), adminApplications()])
      .then(([o, d, a]) => {
        setOv(o);
        setDevs(d);
        setApps(a);
      })
      .catch(() => setErrInit(true));
  }, []);

  const charger = useCallback(
    (silencieux = false) => {
      if (!silencieux) setChargeTable(true);
      adminTrafic({
        developer: f.dev || undefined,
        application: f.app || undefined,
        facturable: f.cat === "" ? undefined : f.cat === "BC",
        statut: f.statut || undefined,
        periode: f.periode,
        recherche: f.q || undefined,
        page,
        taille: TAILLE,
      })
        .then((r) => {
          setRows(r.items);
          setTotal(r.total);
        })
        .catch(() => {
          setRows([]);
          setTotal(0);
        })
        .finally(() => setChargeTable(false));
    },
    [f, page]
  );

  useEffect(() => {
    charger();
  }, [charger]);

  // Auto-rafraîchissement du flux (toutes les 12 s), silencieux.
  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (auto) timer.current = setInterval(() => charger(true), 12000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [auto, charger]);

  const stats = useMemo(() => {
    if (!ov) return null;
    const totalReq = ov.requetesBusinessCore + ov.requetesKernelCore;
    return {
      totalReq,
      pctErreurs: totalReq > 0 ? (ov.nbErreursMois / totalReq) * 100 : 0,
      pctFacturables: totalReq > 0 ? (ov.requetesBusinessCore / totalReq) * 100 : 0,
    };
  }, [ov]);

  const courbe = useMemo(
    () => [...devs].sort((a, b) => a.consoMois - b.consoMois).map((d) => ({ jour: d.email.split("@")[0], total: d.consoMois })),
    [devs]
  );

  const appsOptions = useMemo(() => apps.filter((a) => !f.dev || a.developerId === f.dev), [apps, f.dev]);

  function maj(champ: Partial<Filtres>) {
    setF((x) => ({ ...x, ...champ }));
    setPage(0);
  }

  if (errInit) return <LoadError>Impossible de charger le trafic de la plateforme.</LoadError>;
  if (!ov || !stats)
    return (
      <div className="rounded-xl border border-line bg-surface p-6">
        <LoadingBlock lines={4} />
      </div>
    );

  const nbPages = Math.max(1, Math.ceil(total / TAILLE));

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      {/* En-tête live + mini-stats */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-ok/30 bg-ok-tint px-3 py-1 text-[12.5px] font-semibold text-ok-strong">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok/70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ok" />
          </span>
          Flux en direct
        </span>
        <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-body">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="h-4 w-4 accent-ok-strong" />
          Rafraîchissement auto (12 s)
        </label>
        <button
          onClick={() => charger()}
          className="ml-auto inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-body hover:bg-subtle"
        >
          <IconRefresh className={chargeTable ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Actualiser
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <MiniStat label="Résultats (filtres actuels)" value={nf(total)} accent="brand" icon={<IconActivity />} />
        <MiniStat label="Taux d'erreur (mois)" value={pourcent(stats.pctErreurs / 100, 2)} accent={stats.pctErreurs > 1 ? "danger" : "ok"} icon={<IconShield />} />
        <MiniStat label="Part facturable (mois)" value={pourcent(stats.pctFacturables / 100)} accent="ok" icon={<IconWallet />} />
      </div>

      {/* Filtres + tableau live */}
      <Panel bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line p-4">
          <div className="relative min-w-[200px] flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={f.q}
              onChange={(e) => maj({ q: e.target.value })}
              placeholder="Rechercher un endpoint…"
              className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-[13px] text-body outline-none focus:border-brand"
            />
          </div>
          <Sel value={f.dev} onChange={(v) => setF((x) => ({ ...x, dev: v, app: "" }))}>
            <option value="">Tous les développeurs</option>
            {devs.map((d) => (
              <option key={d.id} value={d.id}>{d.email}</option>
            ))}
          </Sel>
          <Sel value={f.app} onChange={(v) => maj({ app: v })}>
            <option value="">Toutes les applications</option>
            {appsOptions.map((a) => (
              <option key={a.id} value={a.id}>{a.nom}</option>
            ))}
          </Sel>
          <Sel value={f.cat} onChange={(v) => maj({ cat: v as Filtres["cat"] })}>
            <option value="">Toutes catégories</option>
            <option value="BC">API Business Core</option>
            <option value="APP">Application</option>
          </Sel>
          <Sel value={f.statut} onChange={(v) => maj({ statut: v as Filtres["statut"] })}>
            <option value="">Tout statut</option>
            <option value="OK">OK</option>
            <option value="ERREUR">Erreur</option>
          </Sel>
          <Sel value={f.periode} onChange={(v) => maj({ periode: v as Filtres["periode"] })}>
            {PERIODES.map((p) => (
              <option key={p.v} value={p.v}>{p.l}</option>
            ))}
          </Sel>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left">
            <thead>
              <tr className="border-b border-line text-[11.5px] uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-medium">Catégorie</th>
                <th className="px-4 py-3 font-medium">Développeur</th>
                <th className="px-4 py-3 font-medium">Application</th>
                <th className="px-4 py-3 font-medium">Méthode</th>
                <th className="px-4 py-3 font-medium">Endpoint</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Facturable</th>
                <th className="px-4 py-3 text-right font-medium">Durée</th>
                <th className="px-4 py-3 text-right font-medium">Horodatage</th>
              </tr>
            </thead>
            <tbody>
              {rows === null && (
                <tr><td colSpan={9}><div className="p-5"><LoadingBlock lines={4} /></div></td></tr>
              )}
              {rows !== null && rows.length === 0 && (
                <tr><td colSpan={9}><EmptyLine>Aucune requête ne correspond aux filtres sur cette période.</EmptyLine></td></tr>
              )}
              {rows?.map((r) => {
                const erreur = r.statutHttp >= 400;
                const bc = r.categorie === "API Business Core";
                return (
                  <tr key={r.id} className="border-b border-line/70 text-[13px] last:border-0 hover:bg-subtle/50">
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", bc ? "bg-brand/10 text-brand" : "bg-ok-tint text-ok-strong")}>
                        {r.categorie}
                      </span>
                    </td>
                    <td className="px-4 py-3"><span className="block max-w-[180px] truncate text-body" title={r.developerEmail}>{r.developerEmail}</span></td>
                    <td className="px-4 py-3 text-muted">{r.applicationNom ?? "—"}</td>
                    <td className="px-4 py-3"><span className="font-mono text-[12px] font-semibold text-ink">{r.methode}</span></td>
                    <td className="px-4 py-3"><span className="block max-w-[260px] truncate font-mono text-[12px] text-body" title={r.endpoint}>{r.endpoint}</span></td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", erreur ? "bg-danger/10 text-danger" : "bg-ok-tint text-ok-strong")}>
                        <span className={cn("h-1.5 w-1.5 rounded-full", erreur ? "bg-danger" : "bg-ok")} />
                        {r.statutHttp}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {r.facturable ? <span className="text-[12px] font-medium text-ok-strong">Oui</span> : <span className="text-[12px] text-muted">Non</span>}
                    </td>
                    <td className={cn("px-4 py-3 text-right font-mono tabular-nums", r.dureeMs > 1000 ? "text-warn" : "text-body")}>{nf(r.dureeMs)} ms</td>
                    <td className="px-4 py-3 text-right text-[12px] text-muted">{horoFr(r.creeLe)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[12.5px] text-muted">
          <span>{nf(total)} requête(s) · page {page + 1} / {nbPages}</span>
          <div className="flex items-center gap-1">
            <button disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="rounded-lg border border-line px-2.5 py-1 disabled:opacity-40 hover:bg-subtle">‹</button>
            <button disabled={page >= nbPages - 1} onClick={() => setPage((p) => Math.min(nbPages - 1, p + 1))} className="rounded-lg border border-line px-2.5 py-1 disabled:opacity-40 hover:bg-subtle">›</button>
          </div>
        </div>
      </Panel>

      {/* Graphe : trafic par développeur */}
      <Panel title="Statistiques de trafic par développeur" subtitle="Requêtes cumulées ce mois, par développeur">
        {courbe.some((p) => p.total > 0) ? (
          <>
            <LineChart points={courbe} height={240} />
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-[12.5px]">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ok" /> Requêtes / développeur</span>
              <span className="text-muted">{nf(courbe.length)} développeur(s) · survolez la courbe pour le détail.</span>
            </div>
          </>
        ) : (
          <EmptyLine>Aucune requête enregistrée pour le moment.</EmptyLine>
        )}
      </Panel>

      {/* Légende des 2 buckets */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-xl border border-line bg-surface px-5 py-4 text-[12.5px]">
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">API Business Core</span>
          <span className="text-muted">Requêtes facturées à l&apos;usage (clé API).</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-ok-tint px-2 py-0.5 text-[11px] font-semibold text-ok-strong">Application</span>
          <span className="text-muted">Requêtes non facturées (console / design-time).</span>
        </span>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon, accent }: { label: string; value: string; icon: React.ReactNode; accent: "brand" | "ok" | "danger" }) {
  const tints: Record<string, string> = {
    brand: "bg-brand text-white",
    ok: "bg-ok-strong text-white",
    danger: "bg-danger text-white",
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4">
      <span className={cn("grid h-10 w-10 flex-none place-items-center rounded-lg shadow-sm [&_svg]:h-5 [&_svg]:w-5 [&_svg]:stroke-[2]", tints[accent])}>{icon}</span>
      <div>
        <div className="text-[12.5px] text-muted">{label}</div>
        <div className="text-[22px] font-bold leading-tight text-ink tabular-nums">{value}</div>
      </div>
    </div>
  );
}

function Sel({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <div className="relative">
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
    </div>
  );
}
