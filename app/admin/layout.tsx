"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { ButtonLink } from "@/components/Button";
import Espace, { PleinePage, SessionRequise, type EntreeMenu } from "@/components/Espace";
import { IconActivity, IconCrown, IconLayers, IconSearch, IconUsers, IconWallet } from "@/components/icons";
import { AuthProvider, useAuth } from "@/lib/auth-context";

const MENU: EntreeMenu[] = [
  { href: "/admin", label: "Vue d'ensemble", icon: IconLayers, exact: true },
  { href: "/admin/developers", label: "Développeurs", icon: IconUsers },
  { href: "/admin/accounting", label: "Comptabilité", icon: IconWallet },
  { href: "/admin/pricing", label: "Forfaits et prix", icon: IconCrown },
  { href: "/admin/traffic", label: "Trafic", icon: IconActivity },
];

/** Administration du moteur. Chaque route `/v1/admin` vérifie aussi ce droit de son côté. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <SessionRequise>
        <Administration>{children}</Administration>
      </SessionRequise>
    </AuthProvider>
  );
}

function Administration({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profil } = useAuth();
  const [q, setQ] = useState("");

  if (!profil?.admin) {
    return (
      <PleinePage titre="Page réservée à l'administration" action={<ButtonLink href="/console" variant="secondary">Aller à mon espace développeur</ButtonLink>}>
        Le compte {profil?.email} n&apos;a pas accès à cette page.
      </PleinePage>
    );
  }

  function chercher(e: FormEvent) {
    e.preventDefault();
    const terme = q.trim();
    router.push(terme ? `/admin/developers?q=${encodeURIComponent(terme)}` : "/admin/developers");
  }

  return (
    <Espace nom="Business Core" detail="Administration du moteur" menu={MENU} retour={{ href: "/admin", label: "Administration du site" }}
      actions={pathname !== "/admin/developers" && (
        <form onSubmit={chercher} role="search" className="relative max-w-md">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher un développeur" placeholder="Chercher un développeur"
            className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-muted" />
        </form>
      )}>
      {children}
    </Espace>
  );
}
