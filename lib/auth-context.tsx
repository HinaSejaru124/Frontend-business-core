"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { me, ApiError, type Me } from "@/lib/api";
import { SESSION_FINIE, getToken } from "@/lib/session";

/**
 * Qui est là, pour la console et l'administration. La connexion se fait sur BusinessBook ; ici on demande
 * seulement au moteur s'il reconnaît cette session. À la première visite, il crée le compte développeur.
 * - `anon`    : pas de session, ou refusée ;
 * - `bloque`  : compte développeur bloqué par l'administration ;
 * - `panne`   : le moteur ne répond pas. La session reste ouverte, il suffit de réessayer.
 */
export type AuthStatus = "loading" | "anon" | "bloque" | "panne" | "authed";

type AuthState = {
  status: AuthStatus;
  profil: Me | null;
  /** Une session était ouverte et vient de se terminer. */
  finie: boolean;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [profil, setProfil] = useState<Me | null>(null);
  const [finie, setFinie] = useState(false);
  const jeton = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setProfil(null);
      setStatus("anon");
      return;
    }
    try {
      setProfil(await me());
      jeton.current = getToken();
      setFinie(false);
      setStatus("authed");
    } catch (e) {
      const code = e instanceof ApiError ? e.status : 0;
      setStatus(code === 401 ? "anon" : code === 403 ? "bloque" : "panne");
    }
  }, []);

  useEffect(() => {
    void refresh();
    function terminer() {
      jeton.current = null;
      setFinie(true);
      setStatus("anon");
    }
    // Revenir sur l'onglet après s'être déconnecté, ou avoir changé de compte, dans un autre
    function verifier() {
      if (jeton.current && getToken() !== jeton.current) window.location.reload();
    }
    window.addEventListener(SESSION_FINIE, terminer);
    window.addEventListener("focus", verifier);
    return () => {
      window.removeEventListener(SESSION_FINIE, terminer);
      window.removeEventListener("focus", verifier);
    };
  }, [refresh]);

  return <AuthContext.Provider value={{ status, profil, finie, refresh }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const etat = useContext(AuthContext);
  if (!etat) throw new Error("useAuth demande un AuthProvider");
  return etat;
}
