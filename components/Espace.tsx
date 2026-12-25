"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import Logo from "@/components/Logo";
import { Button } from "@/components/Button";
import { IconClose, IconLogout, IconMenu, IconShield } from "@/components/icons";
import { useAuth } from "@/lib/auth-context";
import { adresseConnexion, deconnecter } from "@/lib/session";
import { cn } from "@/lib/cn";

export type EntreeMenu = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** N'est active que sur sa propre adresse, pas sur celles qui la prolongent. */
  exact?: boolean;
};

/** Message au milieu de l'écran, à la place d'un espace qui ne peut pas s'ouvrir. */
export function PleinePage({ titre, children, action }: { titre?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="w-full max-w-md text-center">
        {titre && (
          <>
            <IconShield className="mx-auto h-8 w-8 text-brand" />
            <h1 className="mt-4 text-xl font-bold text-ink">{titre}</h1>
          </>
        )}
        <div className="mt-2 text-sm text-muted" role="status">{children}</div>
        {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
        {titre && <a href="/" className="mt-6 inline-block text-sm text-brand hover:underline">Aller à l&apos;accueil de BusinessBook</a>}
      </div>
    </div>
  );
}

/** Laisse passer une session reconnue par le moteur ; explique tout le reste. */
export function SessionRequise({ children }: { children: ReactNode }) {
  const { status, finie, refresh } = useAuth();

  // Personne n'a rien à lire ici : on va droit à la page de connexion, qui ramène à cette adresse.
  useEffect(() => {
    if (status === "anon" && !finie) window.location.replace(adresseConnexion());
  }, [status, finie]);

  if (status === "authed") return <>{children}</>;
  if (status === "bloque") {
    return (
      <PleinePage titre="Compte développeur bloqué">
        L&apos;administration a bloqué votre accès à cet espace. Écrivez à{" "}
        <a href="mailto:support@yowyob.com" className="text-brand hover:underline">support@yowyob.com</a> pour toute réclamation.
      </PleinePage>
    );
  }
  if (status === "panne") {
    return (
      <PleinePage titre="Business Core ne répond pas" action={<Button onClick={() => void refresh()}>Réessayer</Button>}>
        Votre session reste ouverte. Réessayez dans quelques minutes.
      </PleinePage>
    );
  }
  if (status === "anon" && finie) {
    return (
      <PleinePage titre="Votre session est terminée" action={<Button onClick={() => window.location.assign(adresseConnexion())}>Se connecter</Button>}>
        Reconnectez-vous pour reprendre où vous en étiez.
      </PleinePage>
    );
  }
  return <PleinePage>Ouverture de votre espace…</PleinePage>;
}

/** Cadre commun à la console et à l'administration, le même que celui des espaces de BusinessBook. */
export default function Espace({ nom, detail, lienNom, menu, retour, actions, children }: {
  nom: string;
  detail?: string;
  /** Page qui présente ce que `nom` désigne. */
  lienNom?: string;
  menu: EntreeMenu[];
  retour: { href: string; label: string };
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { profil } = useAuth();
  const [ouvert, setOuvert] = useState(false);
  const email = profil?.email ?? "Mon compte";
  const entree = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors";
  const discret = "text-muted hover:bg-subtle hover:text-ink";

  useEffect(() => setOuvert(false), [pathname]);

  const actuelle = menu.find((e) => (e.exact ? pathname === e.href : pathname === e.href || pathname.startsWith(`${e.href}/`)));
  // Ces pages n'existent que dans le navigateur : leur titre d'onglet aussi
  useEffect(() => {
    document.title = `${actuelle?.label ?? nom} | BusinessBook`;
  }, [actuelle, nom, pathname]);

  return (
    <div className="min-h-screen">
      {ouvert && <div className="fixed inset-0 z-30 bg-night/50 md:hidden" onClick={() => setOuvert(false)} aria-hidden />}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-canvas transition-transform duration-300 md:translate-x-0",
        ouvert ? "translate-x-0" : "-translate-x-full invisible md:visible"
      )}>
        <div className="flex h-16 flex-none items-center justify-between border-b border-line px-4">
          <Logo />
          <button type="button" onClick={() => setOuvert(false)} aria-label="Fermer le menu" className="rounded-lg p-2 text-muted hover:bg-subtle md:hidden">
            <IconClose className="h-5 w-5" />
          </button>
        </div>
        <nav aria-label={nom} className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
          {/* Lien ordinaire : cette page appartient à BusinessBook, pas à la console */}
          <a href={retour.href} className={cn(entree, discret)}>
            <span className="w-5 text-center" aria-hidden>←</span> {retour.label}
          </a>
          <div className="mx-1 my-3 rounded-lg border border-line bg-surface p-3">
            <p className="truncate text-sm font-semibold text-ink">
              {lienNom ? <Link href={lienNom} title={`${nom} : voir ou changer`} className="hover:text-accent hover:underline">{nom}</Link> : nom}
            </p>
            {detail && <p className="truncate text-xs text-muted">{detail}</p>}
          </div>
          {menu.map((entreeMenu) => {
            const { href, label, icon: Icon } = entreeMenu;
            const actif = entreeMenu === actuelle;
            return (
              <Link key={href} href={href} aria-current={actif ? "page" : undefined}
                className={cn(entree, actif ? "bg-tint text-accent" : discret)}>
                <Icon className="h-5 w-5 flex-none" /> {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-line p-2">
          <button type="button" onClick={deconnecter} className={cn(entree, "text-muted hover:bg-danger/10 hover:text-danger")}>
            <IconLogout className="h-5 w-5 flex-none" /> Déconnexion
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col md:pl-64">
        <header className="sticky top-0 z-20 flex h-16 flex-none items-center gap-3 border-b border-line bg-canvas px-4 md:px-8">
          <button type="button" onClick={() => setOuvert(true)} aria-label="Ouvrir le menu" aria-expanded={ouvert} className="rounded-lg p-2 text-ink hover:bg-subtle md:hidden">
            <IconMenu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">{actions}</div>
          <a href="/profile" className="flex min-w-0 items-center gap-3 rounded-lg p-1 hover:bg-subtle" title="Mon profil">
            <span className="hidden max-w-56 truncate text-sm font-medium text-ink sm:block">{email}</span>
            <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-tint text-sm font-semibold text-accent">{email.charAt(0).toUpperCase()}</span>
          </a>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
