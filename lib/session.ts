/**
 * Session de BusinessBook, partagée : la console est servie par le même site et lit le même cookie.
 * Elle ne connecte personne elle-même, et ne garde aucune copie du jeton.
 */
const COOKIE = "bb_access_token";

/** Préfixe de la console, celui de `basePath` dans next.config.mjs. */
export const BASE = "/developpeur";

/** Émis quand le moteur refuse le jeton. */
export const SESSION_FINIE = "bc:session-expired";

export function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const trouve = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  return trouve ? decodeURIComponent(trouve.slice(COOKIE.length + 1)) : null;
}

export function clearToken(): void {
  document.cookie = `${COOKIE}=; Max-Age=0; Path=/`;
}

/** Page de connexion de BusinessBook, avec retour à la page où l'on est. */
export function adresseConnexion(): string {
  const ici = window.location.pathname + window.location.search;
  return `/login?redirect=${encodeURIComponent(ici)}`;
}

/** Ferme la session de tout le site et revient à son accueil. */
export function deconnecter(): void {
  clearToken();
  try {
    localStorage.removeItem("businessbook-auth"); // la personne que BusinessBook affiche
  } catch {
    /* stockage refusé par le navigateur : le cookie suffit */
  }
  window.location.assign("/");
}
