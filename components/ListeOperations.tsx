import type { ReactNode } from "react";
import { ChargementEnErreur, LoadingBlock } from "@/components/Feedback";
import type { Charge, DefinitionOperation } from "@/lib/api";

/** Opérations d'une version, avec le rôle qui les déclenche et leurs étapes dans l'ordre. */
export default function ListeOperations({ operations, vide }: { operations: Charge<DefinitionOperation[]>; vide: ReactNode }) {
  if (operations.state === "loading") return <LoadingBlock lines={2} />;
  if (operations.state === "error") return <ChargementEnErreur />;
  if (operations.data.length === 0) return <>{vide}</>;
  return (
    <ul className="divide-y divide-line rounded-lg border border-line">
      {operations.data.map((operation) => (
        <li key={operation.id} className="px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-ink">{operation.nom}</span>
            {operation.roleDeclencheur && (
              <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-xs text-muted">{operation.roleDeclencheur}</span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-xs text-muted">
            {operation.etapes.map((etape, i) => <span key={i}>{i > 0 && "→ "}{etape.typeEtape}</span>)}
          </div>
        </li>
      ))}
    </ul>
  );
}
