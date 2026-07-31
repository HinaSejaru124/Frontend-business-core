import type { Metadata } from "next";
import LegalDocument, { type BlocLegal } from "@/components/LegalDocument";
import blocs from "@/content/legal/confidentialite.json";

export const metadata: Metadata = {
  title: "Avis de confidentialité — Business Core",
  description: "Avis de confidentialité et de protection des données personnelles de Business Core.",
};

export default function Page() {
  return (
    <LegalDocument
      titre="Avis de confidentialité et de protection des données"
      sousTitre="Comptes développeurs, tenants, modèles métier, opérations, transactions, traces, API et intégrations. Document bilingue français / anglais, publié tel quel."
      version="Bêta publiée · v1.0"
      blocs={blocs as BlocLegal[]}
    />
  );
}
