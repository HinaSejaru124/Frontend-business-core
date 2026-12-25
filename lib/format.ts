/** Nombres et dates écrits à la française, partout pareil. */

/** 0.125 devient « 12,5 % ». */
export function pourcent(part: number, decimales = 1): string {
  return `${(part * 100).toLocaleString("fr-FR", { maximumFractionDigits: decimales })}\u00a0%`;
}

/** « 2026-12-25 » devient « 25 déc. ». */
export function jourCourt(iso: string): string {
  return new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

const ETATS: Record<string, string> = {
  ACTIVE: "Active",
  SUSPENDUE: "En pause",
  FERMEE: "Fermée",
  BROUILLON: "Brouillon",
  PUBLIE: "Publié",
  ARCHIVE: "Archivé",
  COMPLETEE: "Terminée",
  EN_COURS: "En cours",
  COMPENSEE: "Annulée",
};

/** Libellé d'un état renvoyé par le moteur. */
export function etat(code: string): string {
  return ETATS[code] ?? code;
}
