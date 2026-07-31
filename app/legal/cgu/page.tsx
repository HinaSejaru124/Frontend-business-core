import type { Metadata } from "next";
import LegalDocument, { type BlocLegal } from "@/components/LegalDocument";
import blocs from "@/content/legal/cgu.json";

export const metadata: Metadata = {
  title: "Conditions générales d'utilisation — Business Core",
  description: "Conditions générales d'utilisation et de services de la plateforme Business Core.",
};

export default function Page() {
  return (
    <LegalDocument
      titre="Conditions générales d'utilisation et de services"
      sousTitre="Plateforme API déclarative de gestion générique des cœurs de métier. Document bilingue français / anglais, publié tel quel."
      version="Bêta publiée · v1.0"
      blocs={blocs as BlocLegal[]}
    />
  );
}
