"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ButtonLink } from "@/components/Button";
import { Banner, EmptyState, LoadingBlock } from "@/components/Feedback";
import {
  ApiError,
  listApplications,
  listBusinessTypes,
  type Application,
  type BusinessType,
} from "@/lib/api";
import { IconBuilding, IconPlus, IconSearch } from "@/components/icons";
import { cn } from "@/lib/cn";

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

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[] | null>(null);
  const [types, setTypes] = useState<BusinessType[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [statut, setStatut] = useState("");
  const [typeFiltre, setTypeFiltre] = useState("");
  const [tri, setTri] = useState<"nom" | "recent">("recent");

  const charger = useCallback(async () => {
    setLoadError(null);
    try {
      const [apps, tps] = await Promise.all([listApplications(), listBusinessTypes()]);
      setApplications(apps);
      setTypes(tps);
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.detail || e.title : "Chargement impossible.");
    }
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  const nomDuType = (typeId: string) => {
    const t = types.find((x) => x.id === typeId);
    return t ? `${t.code}` : `${typeId.slice(0, 8)}…`;
  };

  // Valeurs distinctes réelles pour alimenter les filtres.
  const statuts = useMemo(() => [...new Set((applications ?? []).map((a) => a.cycleVie))].sort(), [applications]);
  const typesUtilises = useMemo(() => {
    const ids = [...new Set((applications ?? []).map((a) => a.typeId))];
    return ids.map((id) => ({ id, label: nomDuType(id) })).sort((a, b) => a.label.localeCompare(b.label));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applications, types]);

  const filtrees = useMemo(() => {
    let r = [...(applications ?? [])];
    const terme = q.trim().toLowerCase();
    if (terme) r = r.filter((a) => a.nom.toLowerCase().includes(terme));
    if (statut) r = r.filter((a) => a.cycleVie === statut);
    if (typeFiltre) r = r.filter((a) => a.typeId === typeFiltre);
    r.sort((a, b) => (tri === "nom" ? a.nom.localeCompare(b.nom) : b.versionNumber - a.versionNumber));
    return r;
  }, [applications, q, statut, typeFiltre, tri]);

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-wider text-brand">Portail développeur</div>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink">Applications</h1>
          <p className="mt-1 text-sm text-muted">
            Chaque application regroupe, en une seule fiche, sa configuration API (URLs du contrat), ses
            clés, son profil et ses paramètres métier.
          </p>
        </div>
        <ButtonLink href="/console/applications/nouvelle" size="sm">
          <IconPlus className="h-4 w-4" /> Nouvelle application
        </ButtonLink>
      </div>

      {loadError && (
        <div className="mt-6">
          <Banner variant="error">{loadError}</Banner>
        </div>
      )}

      {/* Barre de recherche + filtres (visible dès qu'il y a des applications) */}
      {applications && applications.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher une application…"
              className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-[13px] text-ink outline-none focus:border-brand"
            />
          </div>
          <FiltreSelect value={statut} onChange={setStatut}>
            <option value="">Tous les statuts</option>
            {statuts.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </FiltreSelect>
          <FiltreSelect value={typeFiltre} onChange={setTypeFiltre}>
            <option value="">Tous les types</option>
            {typesUtilises.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </FiltreSelect>
          <FiltreSelect value={tri} onChange={(v) => setTri(v as "nom" | "recent")}>
            <option value="recent">Plus récentes</option>
            <option value="nom">Nom (A-Z)</option>
          </FiltreSelect>
          <span className="ml-auto text-[12.5px] text-muted">{filtrees.length} / {applications.length} application(s)</span>
        </div>
      )}

      <section className="mt-6">
        {applications === null && !loadError && <LoadingBlock />}

        {applications && applications.length === 0 && (
          <EmptyState
            title="Aucune application"
            description="Créez votre première application à partir d'un type métier publié : vous configurerez ses URLs, ses clés et son profil dans sa fiche."
            actionHref="/console/applications/nouvelle"
            actionLabel="Nouvelle application →"
          />
        )}

        {applications && applications.length > 0 && filtrees.length === 0 && (
          <p className="py-10 text-center text-sm text-muted">Aucune application ne correspond à votre recherche.</p>
        )}

        {applications && applications.length > 0 && filtrees.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtrees.map((a) => (
              <div key={a.id} className="flex flex-col border border-line bg-white p-5 card-hover">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-tint text-brand">
                    <IconBuilding className="h-4.5 w-4.5" />
                  </span>
                  <StatutBadge value={a.cycleVie} />
                </div>
                <h2 className="mt-3 truncate font-display text-lg font-bold text-ink" title={a.nom}>
                  {a.nom}
                </h2>
                <dl className="mt-3 space-y-1.5 text-[13px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Type</dt>
                    <dd className="font-mono text-ink">{nomDuType(a.typeId)} · v{a.versionNumber}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Organisation</dt>
                    <dd className="truncate font-mono text-ink" title={a.organizationId ?? undefined}>
                      {a.organizationId ? `${a.organizationId.slice(0, 8)}…` : "Auto"}
                    </dd>
                  </div>
                </dl>
                <div className="mt-5 flex-1" />
                <ButtonLink href={`/console/applications/${a.id}`} variant="secondary" size="sm" className="w-full">
                  Configurer →
                </ButtonLink>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function FiltreSelect({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 appearance-none rounded-lg border border-line bg-white pl-3 pr-8 text-[13px] text-ink outline-none focus:border-brand"
      >
        {children}
      </select>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth={1.6}>
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
  );
}
