import Link from "next/link";
import Container from "./Container";

const LIENS = [
  { label: "Conditions d'utilisation", href: "/legal/cgu" },
  { label: "Confidentialité", href: "/legal/confidentialite" },
  { label: "Cookies et publicité", href: "/legal/cookies" },
];

export default function Footer() {
  const lien = "transition-colors hover:text-brand";
  return (
    <footer className="border-t border-line bg-subtle py-8 text-sm text-muted">
      <Container className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <nav aria-label="Informations" className="flex flex-wrap gap-x-6 gap-y-2">
          {LIENS.map((l) => <Link key={l.href} href={l.href} className={lien}>{l.label}</Link>)}
        </nav>
        <p>
          Aide technique : <a href="mailto:support@yowyob.com" className={lien}>support@yowyob.com</a>
        </p>
        <a href="/" className={lien}>Aller à l&apos;accueil de BusinessBook</a>
      </Container>
    </footer>
  );
}
