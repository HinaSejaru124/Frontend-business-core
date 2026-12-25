"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import Espace, { PleinePage, SessionRequise, type EntreeMenu } from "@/components/Espace";
import { IconActivity, IconBolt, IconBook, IconBraces, IconBuilding, IconLayers } from "@/components/icons";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { getEnterpriseStatus, type EnterpriseStatus } from "@/lib/api";

const CHEMIN_ENTREPRISE = "/console/enterprise";

const MENU: EntreeMenu[] = [
  { href: "/console", label: "Vue d'ensemble", icon: IconLayers, exact: true },
  { href: "/console/applications", label: "Applications", icon: IconBuilding },
  { href: "/console/business-types", label: "Types métier", icon: IconBraces },
  { href: "/console/audit", label: "Audit", icon: IconActivity },
  { href: "/console/docs", label: "Documentation", icon: IconBook },
  { href: "/console/pricing", label: "Forfait et consommation", icon: IconBolt },
];

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <SessionRequise>
        <Console>{children}</Console>
      </SessionRequise>
    </AuthProvider>
  );
}

/**
 * Un développeur travaille pour une seule entreprise (une organisation du kernel) : tant qu'elle n'est pas
 * fixée, l'écran de choix remplace la console. L'administration a son propre espace et n'est pas développeur.
 */
function Console({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profil } = useAuth();
  const admin = !!profil?.admin;
  const [entreprise, setEntreprise] = useState<EnterpriseStatus | null>(null);
  const [panne, setPanne] = useState(false);
  const surChoix = pathname === CHEMIN_ENTREPRISE;

  useEffect(() => {
    if (admin) router.replace("/admin");
  }, [admin, router]);

  // Relu en quittant l'écran de choix : l'entreprise vient d'y être fixée
  useEffect(() => {
    if (admin || entreprise || panne || surChoix) return;
    let vivant = true;
    getEnterpriseStatus()
      .then((s) => {
        if (!vivant) return;
        if (s.etat === "DEFINIE") setEntreprise(s);
        else router.replace(CHEMIN_ENTREPRISE);
      })
      .catch(() => vivant && setPanne(true));
    return () => { vivant = false; };
  }, [admin, entreprise, panne, surChoix, router]);

  if (admin) return <PleinePage>Ouverture de l&apos;administration…</PleinePage>;
  if (surChoix) return <>{children}</>;
  if (panne) {
    return (
      <PleinePage titre="Entreprise introuvable pour le moment" action={<Button onClick={() => setPanne(false)}>Réessayer</Button>}>
        Business Core n&apos;a pas pu lire l&apos;entreprise liée à votre compte.
      </PleinePage>
    );
  }
  if (!entreprise) return <PleinePage>Ouverture de votre espace…</PleinePage>;

  return (
    <Espace nom={profil?.entrepriseNom || entreprise.nom || "Mon entreprise"} detail={profil?.plan ? `Forfait ${profil.plan === "FREE" ? "gratuit" : profil.plan}` : undefined}
      lienNom={CHEMIN_ENTREPRISE} menu={MENU} retour={{ href: "/dashboard", label: "Mon espace" }}>
      {children}
    </Espace>
  );
}
