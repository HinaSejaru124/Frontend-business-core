"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Container from "./Container";
import Logo from "./Logo";
import { ButtonLink } from "./Button";
import { cn } from "@/lib/cn";

const LIENS = [
  { href: "/", label: "Développeurs" },
  { href: "/docs", label: "Documentation" },
  { href: "/pricing", label: "Tarifs" },
];

/** Barre des pages publiques destinées aux développeurs. */
export default function Navbar() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas">
      <Container className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 md:gap-x-8">
        <Logo />
        <nav aria-label="Développeurs" className="order-last -mx-2 flex w-full gap-1 overflow-x-auto md:order-none md:mx-0 md:w-auto md:flex-1">
          {LIENS.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-subtle", pathname === href ? "text-ink" : "text-muted")}>
              {label}
            </Link>
          ))}
        </nav>
        <ButtonLink href="/console" size="sm" className="ml-auto">Ouvrir ma console</ButtonLink>
      </Container>
    </header>
  );
}
