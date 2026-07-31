import type { Metadata } from "next";
import LegalDocument, { type BlocLegal } from "@/components/LegalDocument";
import blocs from "@/content/legal/cookies.json";

export const metadata: Metadata = {
  title: "Cookies, traceurs et publicité — Business Core",
  description: "Notice relative aux cookies, traceurs et à la publicité sur Business Core.",
};

export default function Page() {
  return (
    <LegalDocument
      titre="Cookies, traceurs et publicité"
      sousTitre="Site public, documentation, console, API et télémétrie. Document bilingue français / anglais, publié tel quel."
      version="Bêta publiée · v1.0"
      blocs={blocs as BlocLegal[]}
    />
  );
}
