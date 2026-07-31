import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "success" | "danger" | "onDark";
type Size = "sm" | "md";

/**
 * Boutons de l'application.
 *
 * ⚠️ `cn()` est une simple concaténation (pas de tailwind-merge) : une classe passée en `className`
 * n'écrase PAS celle du variant, les deux se retrouvent dans l'attribut et c'est l'ordre du CSS
 * généré qui tranche. C'est pourquoi il ne faut jamais « corriger » un bouton en surchargeant ses
 * couleurs de l'extérieur — utilisez le variant adapté. Le variant `onDark` existe précisément pour
 * les sections sombres, où l'ancienne surcharge (`variant="secondary"` + `bg-transparent text-white`)
 * laissait gagner le `bg-white` du variant : bouton blanc sur texte blanc, illisible.
 *
 * Retour au clic : chaque variant définit un état `active:` qui remplit/assombrit visiblement le
 * bouton (on « sent » le clic), et l'anneau de focus clavier est un `ring` (box-shadow) qui épouse
 * les coins arrondis — l'`outline` global, carré, était visuellement disgracieux sur ces boutons.
 */
// Pas d'anneau (`ring`) ici : appliqué à tous les boutons, il entourait de bleu le bouton cliqué —
// visible bien au-delà de la navigation clavier, et jugé parasite dans la console et l'administration.
// Le retour au clic est porté par les états `active:` de chaque variant (remplissage + enfoncement),
// et le repère clavier reste assuré par la règle `:focus-visible` globale (jamais déclenchée à la souris).
const BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg border font-semibold whitespace-nowrap " +
  "transition-all duration-150 ease-out select-none " +
  "disabled:opacity-50 disabled:pointer-events-none";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand text-white border-brand shadow-glow-sm hover:bg-brand-hover hover:border-brand-hover " +
    "hover:shadow-glow hover:-translate-y-0.5 active:translate-y-0 active:bg-brand-hover active:shadow-glow-sm active:scale-[0.98]",
  secondary:
    "bg-white text-ink border-line hover:border-ink hover:-translate-y-0.5 hover:shadow-card " +
    "active:translate-y-0 active:bg-tint active:border-brand active:shadow-none active:scale-[0.98]",
  ghost:
    "bg-transparent text-ink border-transparent hover:bg-tint " +
    "active:bg-brand/10 active:border-brand/30 active:scale-[0.98]",
  // Vert plein — action positive / état actif.
  success:
    "bg-ok text-white border-ok hover:bg-ok-strong hover:border-ok-strong hover:-translate-y-0.5 hover:shadow-card " +
    "active:translate-y-0 active:bg-ok-strong active:shadow-none active:scale-[0.98]",
  // Rouge plein — action destructive (révocation).
  danger:
    "bg-danger text-white border-danger hover:bg-[#9c1e15] hover:border-[#9c1e15] hover:-translate-y-0.5 hover:shadow-card " +
    "active:translate-y-0 active:bg-[#9c1e15] active:shadow-none active:scale-[0.98]",
  // Contour clair sur fond sombre : au survol, se remplit de bleu marque, texte blanc conservé.
  onDark:
    "bg-transparent text-white border-white/30 hover:bg-brand hover:border-brand hover:text-white " +
    "hover:-translate-y-0.5 hover:shadow-glow " +
    "active:translate-y-0 active:bg-brand-hover active:border-brand-hover active:scale-[0.98]",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-5 text-sm",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  external = false,
  onClick,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  external?: boolean;
  onClick?: () => void;
}) {
  const cls = cn(BASE, VARIANTS[variant], SIZES[size], className);
  if (external) {
    return (
      <a href={href} className={cls} target="_blank" rel="noreferrer" onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} onClick={onClick}>
      {children}
    </Link>
  );
}
