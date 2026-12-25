import type { Metadata, Viewport } from "next";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: { default: "Développeurs | BusinessBook", template: "%s | BusinessBook" },
  icons: { icon: "/businessbook_logo.png" }, // servie par BusinessBook, à la racine du site
  description:
    "Business Core, l'API de BusinessBook : décrivez une activité en données, puis vendez, réservez et appliquez vos règles depuis votre propre application.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/** Même thème que BusinessBook, qui le garde sous « theme ». Lu avant l'affichage, pour ne pas clignoter. */
const THEME = `(function(){var c=document.documentElement.classList,m=matchMedia("(prefers-color-scheme: dark)");
function a(){var t;try{t=localStorage.getItem("theme")}catch(e){}c.toggle("dark",t==="dark"||(t!=="light"&&m.matches))}
a();m.addEventListener("change",a);addEventListener("storage",a)})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
