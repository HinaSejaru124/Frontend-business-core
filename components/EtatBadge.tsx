import { cn } from "@/lib/cn";
import { etat } from "@/lib/format";

const OUVERT = ["ACTIVE", "PUBLIE", "COMPLETEE"];
const FERME = ["FERMEE", "ARCHIVE", "COMPENSEE"];

/** État d'une application, d'un type métier ou d'une opération. */
export default function EtatBadge({ code }: { code: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
      OUVERT.includes(code) ? "border-ok/60 bg-ok-tint text-ok-strong"
        : FERME.includes(code) ? "border-line bg-subtle text-muted"
          : "border-brand/40 bg-brand/5 text-brand")}>
      {OUVERT.includes(code) && <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />}
      {etat(code)}
    </span>
  );
}
