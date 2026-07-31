import Link from "next/link";
import Container from "./Container";
import Logo from "./Logo";

type FooterLink = { label: string; href: string; external?: boolean };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Produit",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Tarifs", href: "/pricing" },
      { label: "Console", href: "/console" },
    ],
  },
  {
    title: "Développeurs",
    links: [
      // Le lien « Swagger UI » a été retiré le 31/07/2026 : le Swagger du Business Core expose l'API
      // interne de la plateforme (routes d'administration comprises) et n'a pas à être accessible aux
      // développeurs. La référence API complète vit désormais dans la documentation.
      { label: "Référence API", href: "/docs" },
      { label: "Guide développeur", href: "/console/docs" },
      { label: "Audit", href: "/console/audit" },
    ],
  },
];

/**
 * Contacts officiels de la plateforme. Ce sont les SEULES adresses à afficher, ici comme partout
 * ailleurs dans l'application : les mentions précédentes (contacts génériques, « Adossé au Kernel
 * RT-Comops », etc.) ne correspondaient à rien de réel et exposaient inutilement l'infrastructure
 * interne aux visiteurs.
 */
const CONTACTS: { adresse: string; objet: string }[] = [
  { adresse: "privacy@yowyob.com", objet: "Choix et droits" },
  { adresse: "support@yowyob.com", objet: "Technique" },
  { adresse: "legal@yowyob.com", objet: "Questions contractuelles" },
];

const PORTAIL = "https://business-core.yowyob.com/";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <Container className="py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.3fr_.9fr_.9fr_.9fr_1.1fr]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Le cœur métier générique, prêt à l&apos;emploi. Déclarez votre métier en données — pas en
              code — et exécutez vos opérations via une API REST.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="font-display text-[13px] font-semibold uppercase tracking-wider text-ink">
                {col.title}
              </h4>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.external ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-muted transition-colors hover:text-brand"
                      >
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="text-sm text-muted transition-colors hover:text-brand">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h4 className="font-display text-[13px] font-semibold uppercase tracking-wider text-ink">
              Juridique
            </h4>
            <ul className="mt-4 space-y-3">
              {[
                { label: "Conditions d'utilisation", href: "/legal/cgu" },
                { label: "Confidentialité", href: "/legal/confidentialite" },
                { label: "Cookies & publicité", href: "/legal/cookies" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-muted transition-colors hover:text-brand">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-[13px] font-semibold uppercase tracking-wider text-ink">
              Contacts
            </h4>
            <ul className="mt-4 space-y-3">
              {CONTACTS.map((c) => (
                <li key={c.adresse}>
                  <a
                    href={`mailto:${c.adresse}`}
                    className="text-sm text-muted transition-colors hover:text-brand"
                  >
                    {c.adresse}
                  </a>
                  <span className="block text-[12px] text-muted/80">{c.objet}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-line pt-6 text-xs text-muted">
          <span>
            Portail :{" "}
            <a
              href={PORTAIL}
              target="_blank"
              rel="noreferrer"
              className="text-muted transition-colors hover:text-brand"
            >
              {PORTAIL}
            </a>
          </span>
        </div>
      </Container>
    </footer>
  );
}
