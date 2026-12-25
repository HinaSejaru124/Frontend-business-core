import type { ReactNode } from "react";
import { pourcent } from "@/lib/format";
import { cn } from "@/lib/cn";
import { IconChart } from "@/components/icons";

/**
 * Kit d'interface de la console d'administration — reproduit fidèlement la maquette :
 * typographie sobre (chiffres ~26px, libellés ~12.5px gris), cartes blanches à coins
 * légèrement arrondis, ombres douces. Aucune donnée simulée : chaque composant se contente
 * d'afficher ce qu'on lui passe (données réelles issues du backend).
 */

/* ── formats ── */
export const nf = (n: number) => n.toLocaleString("fr-FR");
export const money = (n: number, devise = "FCFA") => `${nf(n)} ${devise}`;
export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })}M`;
  if (n >= 1_000) return `${(n / 1_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })}k`;
  return nf(n);
}

/* ── tuile KPI ── */
export function Kpi({
  label,
  value,
  icon,
  accent = "brand",
  foot,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  accent?: "brand" | "ok" | "danger" | "violet";
  foot?: ReactNode;
}) {
  // Pastilles PLEINES et foncées (icône blanche) — bien lisibles, pas de transparence.
  const tints: Record<string, string> = {
    brand: "bg-brand text-white",
    ok: "bg-ok-strong text-white",
    danger: "bg-danger text-white",
    violet: "bg-[#7C3AED] text-white",
  };
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12.5px] font-medium text-muted">{label}</span>
        <span className={cn("grid h-9 w-9 flex-none place-items-center rounded-lg shadow-sm [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:stroke-[2]", tints[accent])}>{icon}</span>
      </div>
      <div className="mt-2 text-[26px] font-bold leading-none tracking-tight text-ink tabular-nums">{value}</div>
      {foot && <div className="mt-2 text-[12px] text-muted">{foot}</div>}
    </div>
  );
}

/* ── panneau (carte avec en-tête + contrôle à droite) ── */
export function Panel({
  title,
  subtitle,
  right,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-line bg-surface", className)}>
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            {title && <h2 className="truncate text-[15px] font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[12.5px] text-muted">{subtitle}</p>}
          </div>
          {right && <div className="flex-none">{right}</div>}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Petit sélecteur en lecture seule façon maquette (« 30 derniers jours ⌄ »). */
export function FakeSelect({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12.5px] text-muted">
      {children}
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.6}>
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  );
}

/* ── liste numérotée à barres (top développeurs / applications) ── */
export type BarItem = { key: string; label: string; value: number; sub?: string };
export function BarList({ items, color = "#2563EB", unit }: { items: BarItem[]; color?: string; unit?: (n: number) => string }) {
  if (items.length === 0) return <EmptyLine>Aucune donnée pour le moment.</EmptyLine>;
  const max = Math.max(1, ...items.map((i) => i.value));
  const fmt = unit ?? compact;
  return (
    <ol className="space-y-3.5">
      {items.map((it, i) => (
        <li key={it.key}>
          <div className="flex items-center gap-2.5">
            <span className="grid h-5 w-5 flex-none place-items-center rounded-full bg-tint font-mono text-[11px] font-semibold text-brand">
              {i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] text-body" title={it.label}>
              {it.label}
            </span>
            <span className="flex-none font-mono text-[12.5px] font-semibold text-ink">{fmt(it.value)}</span>
          </div>
          <div className="mt-1.5 ml-[30px] h-1.5 overflow-hidden rounded-full bg-subtle">
            <div className="h-full rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ── jauge demi-cercle (consommation moyenne) ── */
export function Gauge({ pct }: { pct: number }) {
  const p = Math.max(0, Math.min(100, pct));
  const R = 52;
  const C = Math.PI * R; // demi-cercle
  const off = C * (1 - p / 100);
  const couleur = p >= 90 ? "#DC2626" : p >= 50 ? "#F59E0B" : "#059669";
  return (
    <div className="relative mx-auto h-[86px] w-[132px]">
      <svg viewBox="0 0 132 74" className="h-full w-full">
        <path d="M14 66 A52 52 0 0 1 118 66" fill="none" stroke="rgb(var(--line))" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M14 66 A52 52 0 0 1 118 66"
          fill="none"
          stroke={couleur}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={off}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="text-[22px] font-bold leading-none text-ink tabular-nums">{pourcent(p / 100, 0)}</div>
        <div className="text-[11px] text-muted">moyenne</div>
      </div>
    </div>
  );
}

/* ── mini histogramme (inscriptions par jour) ── */
export function MiniBars({ values, labels }: { values: number[]; labels?: string[] }) {
  if (values.length === 0 || values.every((v) => v === 0)) return <EmptyLine>Aucune inscription sur la période.</EmptyLine>;
  const max = Math.max(1, ...values);
  return (
    <div className="flex h-[120px] items-end gap-[3px]">
      {values.map((v, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1">
          <div className="flex w-full flex-1 items-end" title={labels?.[i]}>
            <div className="w-full rounded-t bg-brand/85" style={{ height: `${(v / max) * 100}%`, minHeight: v > 0 ? 3 : 0 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── barre empilée « par catégorie » ── */
export function StackedBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-subtle">
        {parts.map((p) => (
          <div key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} className="h-full" />
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {parts.map((p) => (
          <div key={p.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: p.color }} />
            <span className="flex-1 text-[13px] text-body">{p.label}</span>
            <span className="font-mono text-[12.5px] font-semibold text-ink">{nf(p.value)}</span>
            <span className="w-12 text-right text-[12px] text-muted">{pourcent(p.value / total)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── états ── */
export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-[13px] text-muted">{children}</p>;
}

/** Emplacement d'un graphe dont l'historique n'est pas encore exposé par le backend. */
export function ChartPlaceholder({ height = 220, note }: { height?: number; note?: string }) {
  return (
    <div
      className="grid place-items-center rounded-lg border border-dashed border-line bg-subtle/60 text-center"
      style={{ height }}
    >
      <div className="px-6">
        <IconChart className="mx-auto h-6 w-6 text-muted/60" />
        <p className="mt-2 text-[13px] font-medium text-muted">Historique bientôt disponible</p>
        <p className="mt-0.5 text-[12px] text-muted/80">{note ?? "L'agrégation temporelle sera branchée côté serveur."}</p>
      </div>
    </div>
  );
}

/** Bandeau d'erreur de chargement (RFC 7807 côté API). */
export function LoadError({ children }: { children?: ReactNode }) {
  return (
    <div className="rounded-lg border-l-2 border-danger bg-danger/5 px-4 py-3 text-[13px] text-danger">
      {children ?? "Impossible de charger les données."}
    </div>
  );
}
