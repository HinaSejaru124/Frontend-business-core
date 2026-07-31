"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import Logo from "@/components/Logo";
import { ButtonLink } from "@/components/Button";
import {
  IconLayers,
  IconUsers,
  IconActivity,
  IconWallet,
  IconCrown,
  IconLogout,
  IconShield,
  IconSearch,
  IconHelp,
} from "@/components/icons";
import { useAuth } from "@/lib/auth-context";
import { adminMe } from "@/lib/api";
import { cn } from "@/lib/cn";

/**
 * Console d'administration de la plateforme Business Core.
 *
 * <p>Shell BLEU SATURÉ (barre latérale ET barre supérieure de la même couleur que la maquette),
 * texte blanc, recherche centrale, cloche et aide. La double garde d'accès est conservée
 * (session valide PUIS droits admin réels via GET /v1/admin/me).
 */
const NAV = [
  { href: "/admin", label: "Tableau de bord", icon: IconLayers, exact: true, ready: true },
  { href: "/admin/developers", label: "Développeurs", icon: IconUsers, exact: false, ready: true },
  { href: "/admin/accounting", label: "Comptabilité", icon: IconWallet, exact: false, ready: true },
  { href: "/admin/pricing", label: "Paramètres tarifs", icon: IconCrown, exact: false, ready: true },
  { href: "/admin/traffic", label: "Trafic", icon: IconActivity, exact: false, ready: true },
] as const;

const SEARCH_PLACEHOLDER: Record<string, string> = {
  "/admin/accounting": "Rechercher un développeur, facture, paiement…",
  "/admin/developers": "Rechercher un développeur, email…",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, principal, logout } = useAuth();
  const [adminState, setAdminState] = useState<"loading" | "ok" | "denied">("loading");
  const [q, setQ] = useState("");

  useEffect(() => {
    if (status !== "authed") return;
    setAdminState("loading");
    adminMe()
      .then(() => setAdminState("ok"))
      .catch(() => setAdminState("denied"));
  }, [status]);

  if (status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-pulse rounded-lg bg-brand/20" aria-hidden />
          <p className="mt-4 text-sm text-muted">Vérification de votre session…</p>
        </div>
      </div>
    );
  }

  if (status === "anon") {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle px-6">
        <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-glow-sm">
          <IconShield className="mx-auto h-6 w-6 text-brand" />
          <h1 className="mt-4 font-display text-xl font-bold text-ink">Connexion requise</h1>
          <p className="mt-2 text-sm text-muted">
            Connectez-vous avec le compte administrateur pour accéder au poste de pilotage.
          </p>
          <ButtonLink href="/login?tab=login" className="mt-6 w-full">Se connecter</ButtonLink>
        </div>
      </div>
    );
  }

  if (adminState === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle">
        <p className="text-sm text-muted">Vérification des droits d&apos;administration…</p>
      </div>
    );
  }

  if (adminState === "denied") {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle px-6">
        <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-glow-sm">
          <IconShield className="mx-auto h-6 w-6 text-danger" />
          <h1 className="mt-4 font-display text-xl font-bold text-ink">Accès réservé</h1>
          <p className="mt-2 text-sm text-muted">
            Le compte <span className="font-medium text-ink">{principal}</span> n&apos;a pas les droits
            d&apos;administration de la plateforme.
          </p>
          <ButtonLink href="/console" variant="secondary" className="mt-6 w-full">← Retour à ma console</ButtonLink>
        </div>
      </div>
    );
  }

  function onLogout() {
    logout();
    router.push("/");
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const terme = q.trim();
    router.push(terme ? `/admin/developers?q=${encodeURIComponent(terme)}` : "/admin/developers");
  }

  const isActive = (item: (typeof NAV)[number]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);
  const current = NAV.find(isActive)?.label ?? "Administration";
  const initiale = (principal || "?").charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen bg-subtle">
      {/* ── Barre latérale BLEU SATURÉ ── */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-gradient-to-b from-brand to-[#1233c9] text-white md:flex">
        <div className="flex h-16 flex-none items-center gap-2.5 px-6 text-white">
          <Link href="/admin" aria-label="Business Core — Administration" className="text-white">
            <Logo plain />
          </Link>
        </div>
        <div className="px-6 pb-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/60">
          Administration
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {NAV.map((item) => {
            const Icon = item.icon;
            const activeItem = isActive(item);
            const b = "group relative flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13.5px] transition-colors duration-150";

            if (!item.ready) {
              return (
                <div key={item.href} className={cn(b, "cursor-default text-white/45")} title="Bientôt disponible">
                  <Icon className="h-[18px] w-[18px]" />
                  <span className="flex-1">{item.label}</span>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/70">
                    Bientôt
                  </span>
                </div>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  b,
                  activeItem
                    ? "bg-white font-semibold text-brand shadow-[0_6px_18px_-8px_rgba(0,0,0,0.35)]"
                    : "font-medium text-white/85 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            );
          })}

        </nav>

        {/* Carte utilisateur + déconnexion */}
        <div className="flex-none border-t border-white/15 p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
            <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-white font-mono text-sm font-bold text-brand">
              {initiale}
            </span>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold text-white">Administrateur</div>
              <div className="truncate text-[11px] text-white/60">{principal}</div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="mt-1 flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13.5px] text-white/85 transition-colors hover:bg-white/10"
          >
            <IconLogout className="h-[18px] w-[18px]" /> Déconnexion
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:pl-64">
        {/* ── Barre supérieure BLEU SATURÉ (même couleur que la latérale) ── */}
        <header className="sticky top-0 z-30 flex h-16 flex-none items-center gap-4 bg-brand px-5 text-white md:px-8">
          <div className="min-w-0 flex-none">
            <div className="truncate text-[17px] font-semibold text-white">{current}</div>
          </div>

          <form onSubmit={onSearch} className="relative mx-auto hidden w-full max-w-xl md:block">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={SEARCH_PLACEHOLDER[pathname] ?? "Rechercher (développeur, application, clé…)"}
              className="h-9 w-full rounded-lg border border-white/20 bg-white/15 pl-9 pr-14 text-[13px] text-white placeholder:text-white/60 outline-none focus:border-white/40 focus:bg-white/20"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-white/25 px-1.5 py-0.5 font-mono text-[10px] text-white/70">
              ⌘K
            </kbd>
          </form>

          <div className="ml-auto flex items-center gap-1.5">
            <button className="grid h-9 w-9 place-items-center rounded-lg text-white/85 transition-colors hover:bg-white/10" aria-label="Aide">
              <IconHelp className="h-[18px] w-[18px]" />
            </button>
            <div className="ml-1 hidden text-right sm:block">
              <div className="text-[13px] font-semibold leading-tight text-white">Administrateur</div>
              <div className="truncate text-[11px] text-white/60">{principal}</div>
            </div>
            <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-white font-mono text-sm font-bold text-brand">
              {initiale}
            </span>
          </div>
        </header>

        {/* Onglets mobile */}
        <div className="flex gap-1 overflow-x-auto bg-brand px-4 py-2 md:hidden">
          {NAV.map((item) =>
            item.ready ? (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex-none whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
                  isActive(item) ? "bg-white text-brand" : "text-white/70 hover:text-white"
                )}
              >
                {item.label}
              </Link>
            ) : (
              <span key={item.href} className="flex-none whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium text-white/40">
                {item.label}
              </span>
            )
          )}
          <button onClick={onLogout} className="ml-auto flex-none whitespace-nowrap px-3 py-1.5 text-[13px] font-medium text-white/80">
            Quitter
          </button>
        </div>

        <div className="flex-1 px-5 py-6 md:px-8">{children}</div>
      </div>
    </div>
  );
}
