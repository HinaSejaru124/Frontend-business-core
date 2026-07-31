"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ButtonLink, Button } from "@/components/Button";
import { LoadingBlock, OnboardingSteps } from "@/components/Feedback";
import LineChart from "@/components/LineChart";
import DonutChart from "@/components/DonutChart";
import UpgradeModal from "@/components/UpgradeModal";
import { useAuth } from "@/lib/auth-context";
import {
  listBusinessTypes,
  listApplications,
  listRequetes,
  getDashboard,
  getPlans,
  getSparkline,
  type BusinessType,
  type Application,
  type Dashboard,
  type Plan,
  type UsagePoint,
} from "@/lib/api";
import {
  IconArrowRight,
  IconKey,
  IconActivity,
  IconBook,
  IconBuilding,
  IconBan,
  IconCopy,
  IconCheck,
  IconCrown,
  IconLayers,
} from "@/components/icons";
import { cn } from "@/lib/cn";

type Charge<T> = { state: "loading" | "error" | "ok"; data: T };

function fmt(n: number): string {
  return n.toLocaleString("fr-FR");
}

/* ─────────────────────────── Briques de présentation ─────────────────────────── */

/**
 * Carte d'indicateur : pastille colorée + libellé + valeur. Les quatre indicateurs de tête
 * partagent ce composant, ce qui garantit des blocs de même hauteur et un alignement net —
 * l'ancien tableau de bord juxtaposait des encadrés de tailles différentes avec beaucoup de vide.
 */
function Kpi({
  icone: Icone,
  teinte,
  libelle,
  valeur,
  detail,
}: {
  icone: typeof IconBuilding;
  teinte: string;
  libelle: string;
  valeur: string;
  detail?: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 transition-shadow hover:shadow-card">
      <span className={cn("grid h-12 w-12 flex-none place-items-center rounded-xl", teinte)}>
        <Icone className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <div className="truncate text-[13px] text-muted">{libelle}</div>
        <div className="mt-0.5 font-display text-2xl font-bold leading-tight text-ink">{valeur}</div>
        {detail && <div className="mt-0.5 truncate text-[11.5px] text-muted">{detail}</div>}
      </div>
    </div>
  );
}

/** Carte de section — encadrement homogène pour tous les blocs du tableau de bord. */
function Carte({
  titre,
  action,
  children,
  className,
}: {
  titre: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col rounded-2xl border border-line bg-white p-6", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-[15px] font-bold text-ink">{titre}</h2>
        {action}
      </div>
      <div className="mt-5 flex-1">{children}</div>
    </section>
  );
}

/** Barre de consommation d'une métrique du forfait (requêtes, applications). */
function BarreMetrique({
  libelle,
  utilise,
  maximum,
  alerte,
}: {
  libelle: string;
  utilise: number;
  maximum: number;
  alerte?: boolean;
}) {
  const pct = maximum > 0 ? Math.min(100, Math.round((utilise / maximum) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-body">{libelle}</span>
        <span className="font-mono text-[12px] text-muted">
          {fmt(utilise)} / {fmt(maximum)}
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-2.5">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-subtle">
          <div
            className={cn("h-full rounded-full transition-all", alerte ? "bg-danger" : "bg-brand")}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className={cn("w-9 text-right font-mono text-[11px]", alerte ? "text-danger" : "text-muted")}>
          {pct}%
        </span>
      </div>
    </div>
  );
}

function BarChart({ items, labelKey }: { items: { [k: string]: string | number }[]; labelKey: string }) {
  const max = Math.max(1, ...items.map((i) => Number(i.total)));
  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div key={String(item[labelKey])} className="flex items-center gap-3">
          <span className="w-28 truncate text-[13px] text-ink">{String(item[labelKey])}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-subtle">
            <div className="h-full rounded-full bg-brand" style={{ width: `${(Number(item.total) / max) * 100}%` }} />
          </div>
          <span className="w-14 text-right font-mono text-[12px] text-muted">{fmt(Number(item.total))}</span>
        </div>
      ))}
    </div>
  );
}

function StatutBadge({ value }: { value: string }) {
  const style =
    value === "PUBLIE" || value === "ACTIVE" || value === "COMPLETEE"
      ? "text-ok-strong border-ok/60 bg-ok-tint"
      : value === "ARCHIVE" || value === "FERMEE"
        ? "text-muted border-line bg-subtle"
        : "text-brand border-brand/40 bg-brand/5";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", style)}>
      {(value === "PUBLIE" || value === "ACTIVE" || value === "COMPLETEE") && (
        <span className="h-1.5 w-1.5 rounded-full bg-ok" />
      )}
      {value}
    </span>
  );
}

function CopyableId({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  function copier() {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  }
  return (
    <div className="flex items-center gap-2">
      <span className="truncate font-mono text-sm text-ink">{value}</span>
      <button type="button" onClick={copier} className="flex-none text-muted hover:text-brand" aria-label="Copier">
        {copied ? <IconCheck className="h-3.5 w-3.5 text-ok" /> : <IconCopy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

function fmtInstant(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

const PERIODES = [
  { id: "JOUR", label: "1 jour", jours: 1 },
  { id: "SEMAINE", label: "1 semaine", jours: 7 },
  { id: "MOIS", label: "1 mois", jours: 30 },
  { id: "ANNEE", label: "1 année", jours: 365 },
] as const;
type PeriodeId = (typeof PERIODES)[number]["id"];

/** Le journal accepte JOUR/SEMAINE/MOIS ; « 1 année » n'a pas d'équivalent → tout l'historique. */
function periodeJournal(p: PeriodeId): "JOUR" | "SEMAINE" | "MOIS" | null {
  return p === "ANNEE" ? null : p;
}

export default function ConsoleDashboard() {
  const { profil, principal, refresh } = useAuth();
  const [types, setTypes] = useState<Charge<BusinessType[]>>({ state: "loading", data: [] });
  const [applications, setApplications] = useState<Charge<Application[]>>({ state: "loading", data: [] });
  const [usage, setUsage] = useState<Charge<Dashboard | null>>({ state: "loading", data: null });
  const [upgradeOuvert, setUpgradeOuvert] = useState(false);
  const [periode, setPeriode] = useState<PeriodeId>("MOIS");
  const [sparkline, setSparkline] = useState<Charge<UsagePoint[]>>({ state: "loading", data: [] });
  const [plans, setPlans] = useState<Plan[]>([]);

  // Totaux réels de la fenêtre affichée, lus dans le journal des requêtes (mêmes filtres que l'onglet
  // Audit) : on ne déduit rien, on compte. `facturable` cible la même population que la courbe.
  const [totaux, setTotaux] = useState<Charge<{ total: number; echouees: number }>>({
    state: "loading",
    data: { total: 0, echouees: 0 },
  });
  // Répartition réelle : requêtes consommant Business Core vs requêtes propres des applications.
  const [repartition, setRepartition] = useState<Charge<{ businessCore: number; app: number }>>({
    state: "loading",
    data: { businessCore: 0, app: 0 },
  });

  function chargerDashboard() {
    getDashboard()
      .then((data) => setUsage({ state: "ok", data }))
      .catch(() => setUsage({ state: "error", data: null }));
  }

  useEffect(() => {
    listBusinessTypes()
      .then((data) => setTypes({ state: "ok", data }))
      .catch(() => setTypes({ state: "error", data: [] }));
    listApplications()
      .then((data) => setApplications({ state: "ok", data }))
      .catch(() => setApplications({ state: "error", data: [] }));
    getPlans()
      .then(setPlans)
      .catch(() => setPlans([]));
    chargerDashboard();
  }, []);

  useEffect(() => {
    const jours = PERIODES.find((p) => p.id === periode)?.jours ?? 30;
    setSparkline((s) => ({ ...s, state: "loading" }));
    getSparkline(jours)
      .then((data) => setSparkline({ state: "ok", data }))
      .catch(() => setSparkline({ state: "error", data: [] }));
  }, [periode]);

  // Totaux de la fenêtre : une page de taille 1 suffit, seul `total` nous intéresse.
  useEffect(() => {
    const p = periodeJournal(periode);
    setTotaux((t) => ({ ...t, state: "loading" }));
    Promise.all([
      listRequetes({ periode: p, facturable: true }, 0, 1),
      listRequetes({ periode: p, facturable: true, statut: "ERREUR" }, 0, 1),
    ])
      .then(([tout, erreurs]) =>
        setTotaux({ state: "ok", data: { total: tout.total, echouees: erreurs.total } })
      )
      .catch(() => setTotaux({ state: "error", data: { total: 0, echouees: 0 } }));
  }, [periode]);

  // Répartition sur 30 jours — indépendante du sélecteur de la courbe (comparaison stable).
  //
  // `facturable: true` sur le premier appel est essentiel : sans ce filtre, la part « Business Core »
  // agrégeait TOUTES les requêtes de la catégorie, y compris la navigation du développeur dans sa
  // propre console. Elle affichait donc des milliers de requêtes qu'aucune application n'avait émises.
  // Ce que le développeur doit voir, ce sont les deux flux de SES applications : ce qu'elles
  // consomment de l'API (facturable) et ce qu'elles exécutent chez elles (télémétrie, jamais facturée).
  useEffect(() => {
    Promise.all([
      listRequetes({ periode: "MOIS", categorie: "API", facturable: true }, 0, 1),
      listRequetes({ periode: "MOIS", categorie: "APP" }, 0, 1),
    ])
      .then(([api, app]) =>
        setRepartition({ state: "ok", data: { businessCore: api.total, app: app.total } })
      )
      .catch(() => setRepartition({ state: "error", data: { businessCore: 0, app: 0 } }));
  }, []);

  const dash = usage.data;

  const onboardingSteps = [
    { label: "Compte créé et connecté", done: true },
    {
      label: "Au moins une application",
      done: (dash?.nombreApplications ?? 0) > 0 || applications.data.length > 0,
      href: "/console/applications",
    },
    {
      label: "Au moins une clé API active",
      done: (dash?.nombreClesActives ?? 0) > 0,
      href: "/console/applications",
    },
    { label: "Première requête effectuée", done: (dash?.requetesCeMois ?? 0) > 0 },
  ];
  const onboardingPct = Math.round(
    (onboardingSteps.filter((s) => s.done).length / onboardingSteps.length) * 100
  );

  // Nom d'affichage : dérivé de l'e-mail réel (aucun nom n'est stocké côté compte développeur).
  const nomAffiche = (principal ?? "").split("@")[0] || "développeur";
  const dateDuJour = new Date().toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Limite d'applications du forfait courant, telle que paramétrée par l'administrateur.
  const planCourant = plans.find((p) => p.code === dash?.plan);
  const appsIllimitees =
    planCourant?.applicationsIllimitees === true || planCourant?.applicationsMax === -1;
  const appsMax = planCourant?.applicationsMax;
  const afficherBarreApps = planCourant != null && appsMax != null && !appsIllimitees && appsMax > 0;

  const reussies = Math.max(0, totaux.data.total - totaux.data.echouees);
  const libellePeriode =
    periode === "JOUR"
      ? "aujourd'hui"
      : periode === "SEMAINE"
        ? "7 derniers jours"
        : periode === "MOIS"
          ? "30 derniers jours"
          : "tout l'historique";

  return (
    <div className="animate-fade-up">
      {/* ── Salutation ── */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-bold leading-tight text-ink">
            Bonjour, {nomAffiche}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Voici un aperçu de votre activité et de l&apos;utilisation de vos ressources.
          </p>
        </div>
        <div className="flex-none rounded-xl border border-line bg-white px-4 py-2.5 text-[13px] text-body">
          Aujourd&apos;hui : <span className="font-medium text-ink">{dateDuJour}</span>
        </div>
      </div>

      {/* ── Indicateurs de tête ── */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Pastilles en aplat plein et icône blanche : les fonds translucides (bg-…/10) donnaient des
            icônes délavées, peu lisibles. */}
        <Kpi
          icone={IconBuilding}
          teinte="bg-brand text-white"
          libelle="Applications"
          valeur={dash ? fmt(dash.nombreApplications) : "—"}
          detail={afficherBarreApps ? `sur ${fmt(appsMax as number)} autorisées` : undefined}
        />
        <Kpi
          icone={IconKey}
          teinte="bg-ok-strong text-white"
          libelle="Clés API actives"
          valeur={dash ? fmt(dash.nombreClesActives) : "—"}
        />
        <Kpi
          icone={IconActivity}
          teinte="bg-[#5B47D1] text-white"
          libelle="Requêtes consommées"
          valeur={dash ? fmt(dash.requetesCeMois) : "—"}
          detail="ce mois-ci"
        />
        <Kpi
          icone={IconBan}
          teinte="bg-danger text-white"
          libelle="Clés révoquées"
          valeur={dash ? fmt(dash.nombreClesRevoquees) : "—"}
        />
      </div>

      {/* ── Journal des requêtes + forfait ── */}
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Carte
          titre="Journal des requêtes"
          action={
            <Link href="/console/pricing" className="text-[12px] font-semibold text-brand hover:underline">
              Détails complets →
            </Link>
          }
        >
          {usage.state === "loading" && <LoadingBlock />}
          {usage.state === "error" && (
            <div className="text-sm text-danger">Impossible de charger la consommation.</div>
          )}
          {usage.state === "ok" && dash && (
            <>
              <div className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-subtle p-1">
                {PERIODES.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPeriode(p.id)}
                    className={cn(
                      "rounded-lg px-3.5 py-1.5 text-[12px] font-semibold transition-all duration-200",
                      periode === p.id ? "bg-brand text-white shadow-sm" : "text-body hover:text-ink"
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="mt-5">
                {sparkline.state === "loading" && <LoadingBlock />}
                {sparkline.state === "error" && (
                  <div className="text-sm text-danger">Impossible de charger la courbe.</div>
                )}
                {sparkline.state === "ok" && <LineChart points={sparkline.data} height={260} />}
              </div>

              {/* Totaux de la fenêtre affichée — comptés dans le journal, pas estimés. */}
              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-3">
                <div>
                  <div className="flex items-center gap-2 text-[12px] text-muted">
                    <span className="h-2 w-2 rounded-full bg-brand" /> Total requêtes
                  </div>
                  <div className="mt-1 font-display text-xl font-bold text-ink">
                    {totaux.state === "ok" ? fmt(totaux.data.total) : "—"}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-[12px] text-muted">
                    <span className="h-2 w-2 rounded-full bg-ok" /> Requêtes réussies
                  </div>
                  <div className="mt-1 font-display text-xl font-bold text-ink">
                    {totaux.state === "ok" ? fmt(reussies) : "—"}
                    {totaux.state === "ok" && totaux.data.total > 0 && (
                      <span className="ml-1.5 text-[12px] font-normal text-muted">
                        ({((reussies / totaux.data.total) * 100).toFixed(1)}%)
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-[12px] text-muted">
                    <span className="h-2 w-2 rounded-full bg-danger" /> Requêtes échouées
                  </div>
                  <div className="mt-1 font-display text-xl font-bold text-ink">
                    {totaux.state === "ok" ? fmt(totaux.data.echouees) : "—"}
                    {totaux.state === "ok" && totaux.data.total > 0 && (
                      <span className="ml-1.5 text-[12px] font-normal text-muted">
                        ({((totaux.data.echouees / totaux.data.total) * 100).toFixed(1)}%)
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[11.5px] text-muted">
                Requêtes facturables sur {libellePeriode}.
              </p>

              {dash.bloque && (
                <p className="mt-5 rounded-xl border-l-2 border-danger bg-danger/5 px-4 py-3 text-sm text-danger">
                  Quota mensuel atteint : vos clés d&apos;API sont bloquées (HTTP 402).{" "}
                  <button onClick={() => setUpgradeOuvert(true)} className="font-semibold underline underline-offset-2">
                    Passez à un plan supérieur
                  </button>
                  .
                </p>
              )}
            </>
          )}
        </Carte>

        {/* Forfait : une barre par métrique réellement limitée */}
        {/* Un seul bouton d'action, placé en en-tête de la carte : « Gérer » et « Mettre à niveau »
            ouvraient la même fenêtre de changement de forfait. */}
        <Carte
          titre="Votre forfait"
          action={
            <Button size="sm" onClick={() => setUpgradeOuvert(true)}>
              Mettre à niveau
            </Button>
          }
        >
          {usage.state === "ok" && dash ? (
            <div className="flex h-full flex-col">
              <div className="flex items-center gap-2">
                <IconCrown className="h-4 w-4 text-brand" />
                <span className="font-display text-xl font-bold text-ink">{dash.plan}</span>
                <span className="rounded-full border border-brand/35 bg-brand/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand">
                  Actuel
                </span>
              </div>
              {planCourant && (
                <div className="mt-3 font-display text-2xl font-bold text-ink">
                  {planCourant.prixMensuel > 0 ? (
                    <>
                      {fmt(planCourant.prixMensuel)}
                      <span className="ml-1 text-[13px] font-medium text-muted">
                        {planCourant.devise} / mois
                      </span>
                    </>
                  ) : (
                    <>
                      Gratuit
                      <span className="ml-1 text-[13px] font-medium text-muted">/ mois</span>
                    </>
                  )}
                </div>
              )}

              <div className="mt-6 space-y-4 border-t border-line pt-5">
                {dash.quotaMensuel < 0 ? (
                  <div className="flex items-center gap-2 text-[13px] text-body">
                    <IconCheck className="h-4 w-4 text-ok" /> Requêtes illimitées
                  </div>
                ) : (
                  <BarreMetrique
                    libelle="Requêtes API"
                    utilise={dash.requetesCeMois}
                    maximum={dash.quotaMensuel}
                    alerte={dash.bloque}
                  />
                )}

                {/* La barre « Applications » n'apparaît QUE si le forfait les limite réellement. */}
                {afficherBarreApps ? (
                  <BarreMetrique
                    libelle="Applications"
                    utilise={dash.nombreApplications}
                    maximum={appsMax as number}
                    alerte={dash.nombreApplications >= (appsMax as number)}
                  />
                ) : (
                  planCourant && (
                    <div className="flex items-center gap-2 text-[13px] text-body">
                      <IconCheck className="h-4 w-4 text-ok" /> Applications illimitées
                    </div>
                  )
                )}
              </div>

            </div>
          ) : (
            <LoadingBlock lines={3} />
          )}
        </Carte>
      </div>

      {/* ── Répartition / Top applications / Activité récente ── */}
      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Carte titre="Répartition des requêtes">
          {repartition.state === "loading" && <LoadingBlock lines={3} />}
          {repartition.state === "error" && (
            <div className="text-sm text-danger">Impossible de charger la répartition.</div>
          )}
          {repartition.state === "ok" &&
            (repartition.data.businessCore + repartition.data.app === 0 ? (
              <p className="text-sm text-muted">Aucune requête sur les 30 derniers jours.</p>
            ) : (
              <>
                <DonutChart
                  slices={[
                    { label: "API Business Core", value: repartition.data.businessCore },
                    { label: "Mes applications", value: repartition.data.app },
                  ]}
                />
                <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
                  30 derniers jours. « API Business Core » = ce que vos applications consomment de
                  l&apos;API, la seule part <strong>facturée</strong> ; « Mes applications » = les
                  requêtes traitées par vos propres serveurs, jamais facturées.
                </p>
              </>
            ))}
        </Carte>

        <Carte
          titre="Top applications"
          action={
            <Link href="/console/applications" className="text-[12px] font-semibold text-brand hover:underline">
              Tout voir →
            </Link>
          }
        >
          {!dash && <LoadingBlock lines={3} />}
          {dash && dash.topApplications.length === 0 && (
            <p className="text-sm text-muted">Aucune requête sur les 30 derniers jours.</p>
          )}
          {dash && dash.topApplications.length > 0 && (
            <BarChart
              items={dash.topApplications.map((e) => ({ nom: e.nom, total: e.total }))}
              labelKey="nom"
            />
          )}
        </Carte>

        <Carte
          titre="Activité récente"
          action={
            <Link href="/console/audit" className="text-[12px] font-semibold text-brand hover:underline">
              Tout voir →
            </Link>
          }
        >
          {!dash && <LoadingBlock lines={3} />}
          {dash && dash.activiteRecente.length === 0 && (
            <p className="text-sm text-muted">Aucune opération exécutée pour le moment.</p>
          )}
          {dash && dash.activiteRecente.length > 0 && (
            <ul className="space-y-3.5">
              {dash.activiteRecente.slice(0, 5).map((a, i) => (
                <li key={`${a.applicationId}-${a.creeLe}-${i}`} className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-lg",
                      a.statut === "COMPLETEE" ? "bg-ok/10 text-ok-strong" : "bg-brand/10 text-brand"
                    )}
                  >
                    <IconLayers className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-ink">{a.operationNom}</div>
                    <div className="truncate text-[12px] text-muted">{a.applicationNom}</div>
                  </div>
                  <span className="flex-none whitespace-nowrap font-mono text-[11px] text-muted">
                    {fmtInstant(a.creeLe)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Carte>
      </div>

      {upgradeOuvert && (
        <UpgradeModal
          planActuel={dash?.plan ?? null}
          onClose={() => setUpgradeOuvert(false)}
          onChanged={() => {
            // Ne ferme PAS ici : la modal gère elle-même sa fermeture animée après confirmation.
            chargerDashboard();
            void refresh(); // resynchronise profil.plan (auth-context)
          }}
        />
      )}

      {/* ── Identité technique ── */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="text-[12px] uppercase tracking-wider text-muted">Developer ID</div>
          <div className="mt-1.5">{profil?.developerId ? <CopyableId value={profil.developerId} /> : "—"}</div>
          <div className="mt-1 text-[11px] text-muted">Valeur de X-BC-Client-Id</div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="text-[12px] uppercase tracking-wider text-muted">Tenant</div>
          <div className="mt-1.5 truncate font-mono text-sm text-ink">{profil?.tenantId ?? "—"}</div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="text-[12px] uppercase tracking-wider text-muted">Acteur</div>
          <div className="mt-1.5 truncate font-mono text-sm text-ink">{profil?.actorId || "—"}</div>
        </div>
      </div>

      {!profil?.owner && (
        <p className="mt-4 rounded-xl border-l-2 border-brand bg-tint px-4 py-3 text-sm text-ink">
          Pour créer une application, vous devez être <strong>OWNER</strong>. Rapprochez-vous de
          l&apos;administrateur.
        </p>
      )}

      {/* ── Applications / Types métier ── */}
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Carte
          titre="Applications"
          action={
            <ButtonLink href="/console/applications" variant="secondary" size="sm">
              {dash ? `${fmt(dash.nombreApplications)} au total →` : "Tout voir →"}
            </ButtonLink>
          }
        >
          {applications.state === "loading" && <LoadingBlock lines={2} />}
          {applications.state === "ok" && applications.data.length === 0 && (
            <div className="text-sm text-muted">
              Aucune application.{" "}
              <Link href="/console/applications" className="text-brand underline-offset-2 hover:underline">
                Créer une application
              </Link>
            </div>
          )}
          {applications.state === "ok" && applications.data.length > 0 && (
            <div className="-mx-2">
              {applications.data.slice(0, 5).map((b, i) => (
                <Link
                  key={b.id}
                  href={`/console/applications/${b.id}`}
                  className={cn(
                    "flex items-center gap-4 rounded-lg px-2 py-3 transition-colors hover:bg-subtle",
                    i !== 0 && "border-t border-line"
                  )}
                >
                  <span className="truncate text-sm font-medium text-ink">{b.nom}</span>
                  <span className="font-mono text-[12px] text-muted">v{b.versionNumber}</span>
                  <span className="ml-auto flex-none">
                    <StatutBadge value={b.cycleVie} />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Carte>

        <Carte
          titre="Types métier"
          action={
            <ButtonLink href="/console/business-types" variant="secondary" size="sm">
              {types.state === "ok" ? `${types.data.length} au total →` : "Tout voir →"}
            </ButtonLink>
          }
        >
          {types.state === "loading" && <LoadingBlock lines={2} />}
          {types.state === "error" && (
            <div className="text-sm text-danger">Impossible de charger les types métier.</div>
          )}
          {types.state === "ok" && types.data.length === 0 && (
            <div className="text-sm text-muted">
              Aucun type métier.{" "}
              <Link href="/console/docs" className="text-brand underline-offset-2 hover:underline">
                Voir la documentation
              </Link>
            </div>
          )}
          {types.state === "ok" && types.data.length > 0 && (
            <div className="-mx-2">
              {types.data.slice(0, 5).map((t, i) => (
                <div
                  key={t.id}
                  className={cn("flex items-center gap-4 px-2 py-3", i !== 0 && "border-t border-line")}
                >
                  <code className="font-mono text-[13px] font-medium text-ink">{t.code}</code>
                  <span className="truncate text-sm text-muted">{t.nom}</span>
                  <span className="ml-auto flex-none">
                    <StatutBadge value={t.statut} />
                  </span>
                </div>
              ))}
            </div>
          )}
        </Carte>
      </div>

      {/* ── Top opérations ── */}
      {dash && dash.topOperations.length > 0 && (
        <div className="mt-5">
          <Carte titre="Top opérations (30 jours)">
            <BarChart
              items={dash.topOperations.map((o) => ({ nom: o.nom, total: o.total }))}
              labelKey="nom"
            />
          </Carte>
        </div>
      )}

      {/* ── Démarrage — descendu en bas de page ── */}
      <div className="mt-5">
        <Carte
          titre="Démarrage"
          action={<span className="font-mono text-sm font-semibold text-brand">{onboardingPct}%</span>}
        >
          <OnboardingSteps steps={onboardingSteps} />
        </Carte>
      </div>

      {/* ── Accès rapides ── */}
      <h2 className="mt-8 font-display text-[15px] font-bold text-ink">Accès rapides</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { href: "/console/applications", icon: IconBuilding, t: "Applications", d: "Créer, configurer et administrer vos applications." },
          { href: "/console/business-types", icon: IconKey, t: "Types métier", d: "Le modèle (offres, rôles, règles) de vos applications." },
          { href: "/console/audit", icon: IconActivity, t: "Audit", d: "Traces d'exécution de vos opérations." },
          { href: "/console/docs", icon: IconBook, t: "Documentation", d: "Référence complète de l'API." },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.href}
              href={c.href}
              className="group rounded-2xl border border-line bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-brand" />
                <IconArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-1" />
              </div>
              <div className="mt-3 font-display text-[14.5px] font-bold text-ink">{c.t}</div>
              <p className="mt-1 text-[13px] text-muted">{c.d}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
