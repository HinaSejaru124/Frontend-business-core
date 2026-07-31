"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import Logo from "@/components/Logo";
import { ButtonLink } from "@/components/Button";
import {
  IconLayers,
  IconActivity,
  IconBook,
  IconBolt,
  IconBuilding,
  IconBraces,
  IconLogout,
  IconShield,
} from "@/components/icons";
import { useAuth } from "@/lib/auth-context";
import { adminMe, getEnterpriseStatus, type EnterpriseStatus } from "@/lib/api";
import { cn } from "@/lib/cn";

const CHEMIN_ENTREPRISE = "/console/enterprise";

const NAV = [
  { href: "/console", label: "Tableau de bord", icon: IconLayers, exact: true },
  { href: "/console/business-types", label: "Types métier", icon: IconBraces },
  { href: "/console/applications", label: "Applications", icon: IconBuilding },
  { href: "/console/audit", label: "Audit", icon: IconActivity },
  { href: "/console/docs", label: "Documentation", icon: IconBook },
  { href: "/console/pricing", label: "Tarifs & Consommation", icon: IconBolt },
];

/**
 * Shell PLEIN ÉCRAN de l'espace développeur.
 * C'est une application distincte du site vitrine : aucune navbar marketing ici
 * (cf. SiteChrome). Sidebar fixe à gauche + barre supérieure ; le contenu occupe
 * toute la largeur restante. La garde d'authentification vit ICI, en un seul endroit.
 */
export default function ConsoleLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, principal, profil, logout } = useAuth();
  const [sessionExpired, setSessionExpired] = useState(false);
  const [estAdmin, setEstAdmin] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);
  const [entrepriseStatut, setEntrepriseStatut] = useState<EnterpriseStatus | null>(null);

  useEffect(() => {
    function onExpired() {
      setSessionExpired(true);
    }
    window.addEventListener("bc:session-expired", onExpired);
    return () => window.removeEventListener("bc:session-expired", onExpired);
  }, []);

  // L'administrateur n'est PAS un développeur : s'il atterrit sur la console dev, on le renvoie vers
  // son poste de pilotage /admin. La console développeur ne comporte plus d'entrée « Administration ».
  useEffect(() => {
    if (status !== "authed") {
      setEstAdmin(false);
      setAdminCheckDone(false);
      return;
    }
    adminMe()
      .then(() => {
        setEstAdmin(true);
        router.replace("/admin");
      })
      .catch(() => setEstAdmin(false))
      .finally(() => setAdminCheckDone(true));
  }, [status, router]);

  useEffect(() => {
    if (status === "authed") setSessionExpired(false);
  }, [status]);

  // Thème « Entreprise » : un développeur travaille pour une seule entreprise (= une organisation
  // kernel). Tant qu'elle n'est pas fixée (choix requis ou nom requis), on bloque l'accès au reste de
  // la console et on renvoie vers l'écran de sélection — sauf si on y est déjà (évite la boucle).
  // Réévalué à chaque navigation (pathname en dépendance) pour capter immédiatement le résultat d'une
  // sélection/provisioning tout juste effectué sur cet écran.
  useEffect(() => {
    if (status !== "authed" || !adminCheckDone || estAdmin) return;
    let vivant = true;
    getEnterpriseStatus()
      .then((s) => vivant && setEntrepriseStatut(s))
      .catch(() => {});
    return () => {
      vivant = false;
    };
  }, [status, adminCheckDone, estAdmin, pathname]);

  useEffect(() => {
    if (entrepriseStatut && entrepriseStatut.etat !== "DEFINIE" && pathname !== CHEMIN_ENTREPRISE) {
      router.replace(CHEMIN_ENTREPRISE);
    }
  }, [entrepriseStatut, pathname, router]);

  // ── Garde : session en cours de vérification ──
  if (status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-pulse bg-line" aria-hidden />
          <p className="mt-4 text-sm text-muted">Vérification de votre session…</p>
        </div>
      </div>
    );
  }

  // ── Garde : pas de session valide ──
  if (status === "anon") {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle px-6">
        <div className="w-full max-w-md border border-line bg-white p-8 text-center">
          <IconShield className="mx-auto h-6 w-6 text-brand" />
          <h1 className="mt-4 font-display text-xl font-bold text-ink">
            {sessionExpired ? "Session expirée" : "Connexion requise"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {sessionExpired
              ? "Votre session a expiré. Reconnectez-vous pour continuer."
              : "Votre session n'est pas active. Connectez-vous pour accéder à votre espace."}
          </p>
          <ButtonLink href="/login?tab=login" className="mt-6 w-full">
            Se connecter
          </ButtonLink>
          <Link href="/" className="mt-4 inline-block text-xs text-muted hover:text-ink">
            ← Retour au site
          </Link>
        </div>
      </div>
    );
  }

  // ── Garde : un administrateur ne voit pas la console développeur, on le renvoie vers /admin ──
  if (estAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle">
        <p className="text-sm text-muted">Redirection vers la console d&apos;administration…</p>
      </div>
    );
  }

  // ── L'écran de sélection d'entreprise se gère seul (pas de sidebar/console tant qu'elle n'est pas fixée) ──
  if (pathname === CHEMIN_ENTREPRISE) {
    return <div className="min-h-screen bg-subtle">{children}</div>;
  }

  // ── Garde : entreprise pas encore résolue — on bloque le reste de la console le temps de la fixer ──
  if (adminCheckDone && !entrepriseStatut) {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle">
        <p className="text-sm text-muted">Vérification de votre entreprise…</p>
      </div>
    );
  }
  if (entrepriseStatut && entrepriseStatut.etat !== "DEFINIE") {
    return (
      <div className="grid min-h-screen place-items-center bg-subtle">
        <p className="text-sm text-muted">Redirection vers la sélection de votre entreprise…</p>
      </div>
    );
  }

  function onLogout() {
    logout();
    router.push("/");
  }

  const isActive = (item: (typeof NAV)[number]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);
  const current = NAV.find(isActive)?.label ?? "Espace développeur";

  return (
    <div className="flex min-h-screen bg-subtle">
      {/* ── Sidebar bleue (bleu marque, pas un bleu foncé) : la navigation devient un bloc de couleur
           plein, l'item actif ressort en pastille blanche. ── */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-brand md:flex">
        <div className="flex h-16 flex-none items-center border-b border-white/15 px-6">
          <Link href="/console" aria-label="Business Core">
            <Logo plain surDegrade />
          </Link>
        </div>

        {/* Navigation — inactif : blanc adouci ; actif : pastille blanche, texte bleu */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {NAV.map((item) => {
            const Icon = item.icon;
            const activeItem = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative mb-1 flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm transition-all duration-200 ease-out",
                  activeItem
                    ? "bg-white font-semibold text-brand shadow-sm"
                    : "text-white/85 hover:bg-white/12 hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 transition-colors",
                    activeItem ? "text-brand" : "text-white/85 group-hover:text-white"
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Déconnexion */}
        <div className="flex-none border-t border-white/15 p-3">
          <button
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm text-white/85 transition-colors hover:bg-white/12 hover:text-white"
          >
            <IconLogout className="h-4 w-4" /> Se déconnecter
          </button>
        </div>
      </aside>

      {/* ── Zone principale (décalée de la sidebar) ── */}
      <div className="flex min-w-0 flex-1 flex-col md:pl-64">
        {/* Barre supérieure — identité connectée en haut à droite (seul endroit où elle apparaît) */}
        {/* Bandeau supérieur bleu, dans la continuité de la sidebar : entreprise à gauche, développeur
            à droite. Pas de cloche de notification — il n'y a rien de réel à y afficher. */}
        <header className="sticky top-0 z-30 flex h-16 flex-none items-center justify-between gap-4 bg-brand px-6 md:px-10">
          <div className="min-w-0">
            <div className="truncate font-display text-[15px] font-semibold text-white">
              {profil?.entrepriseNom || "Mon entreprise"}
            </div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-white/70">{current}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="truncate text-[13.5px] font-semibold leading-tight text-white">
                {principal || "Mon compte"}
              </div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-white/70">
                {profil?.owner ? "Owner" : "Développeur"}
                {profil?.plan && <span> · {profil.plan}</span>}
              </div>
            </div>
            <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-white/15 font-mono text-sm font-semibold text-white ring-1 ring-white/25">
              {(principal || "?").charAt(0).toUpperCase()}
            </span>
          </div>
        </header>

        {/* Onglets mobile (sidebar cachée) */}
        <div className="flex gap-1 overflow-x-auto border-b border-line bg-white px-4 py-2 md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex-none whitespace-nowrap px-3 py-1.5 text-[13px] font-medium transition-colors",
                isActive(item) ? "bg-ink text-white" : "text-muted hover:text-ink"
              )}
            >
              {item.label}
            </Link>
          ))}
          <button
            onClick={onLogout}
            className="ml-auto flex-none whitespace-nowrap px-3 py-1.5 text-[13px] font-medium text-danger"
          >
            Déconnexion
          </button>
        </div>

        {/* Contenu — pleine largeur */}
        <div className="flex-1 px-6 py-8 md:px-10">{children}</div>
      </div>
    </div>
  );
}
