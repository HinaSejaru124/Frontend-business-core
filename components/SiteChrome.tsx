"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";

/** Pages publiques : barre et pied de page. La console et l'administration ont leur propre cadre. */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (/^\/(console|admin)(\/|$)/.test(pathname)) return <>{children}</>;
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
