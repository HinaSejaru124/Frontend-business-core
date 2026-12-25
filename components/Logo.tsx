import Image from "next/image";
import logo from "@/public/businessbook_logo.png";
import { cn } from "@/lib/cn";

/** Marque de la plateforme. Elle ramène à l'accueil de BusinessBook, hors de la console. */
export default function Logo({ className }: { className?: string }) {
  return (
    <a href="/" className={cn("inline-flex items-center gap-2 text-ink", className)}>
      <Image src={logo} alt="" width={40} height={40} className="rounded-lg" priority unoptimized />
      <span className="text-xl font-bold tracking-tight">BusinessBook</span>
    </a>
  );
}
