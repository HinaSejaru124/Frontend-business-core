import type { Metadata } from "next";
import { Roboto, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import { AuthProvider } from "@/lib/auth-context";

// Typographie alignée sur https://accounting.yowyob.com (exigence fonctionnelle) : cet ERP Yowyob
// sert Roboto en police d'interface et Geist Mono en monospace. Toute l'application repose désormais
// sur ce couple — auparavant Plus Jakarta Sans / JetBrains Mono.
// La hiérarchie reste faite au POIDS et à la couleur (titres en gras, texte courant en 400), pas en
// changeant de famille : le 900 est chargé pour que les grands titres gardent leur présence, Roboto
// étant moins large que Plus Jakarta Sans à poids égal.
const sans = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  variable: "--font-sans",
  display: "swap",
});
// Monospace RÉSERVÉE au code et aux identifiants techniques — jamais aux titres/labels d'UI.
const mono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Business Core — Le cœur métier prêt à l'emploi",
  description:
    "L'API qui donne aux développeurs un cœur métier générique, au-dessus du Kernel. Déclarez votre métier en données, pas en code.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${sans.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col bg-white font-sans text-body antialiased">
        <AuthProvider>
          <SiteChrome>{children}</SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
