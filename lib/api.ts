
/**
 * Client d'appel à l'API Business Core.
 * Base URL via NEXT_PUBLIC_API_BASE_URL. Auth = JWT kernel (login) rejoué en `Authorization: Bearer`.
 * Erreurs au format RFC 7807 (application/problem+json). AUCUN endpoint inventé — cf. lib/endpoints.ts.
 */

// Défaut = 8081 (port réel du backend Business Core ; 8080 était l'ancien port, source de 404 quand
// NEXT_PUBLIC_API_BASE_URL n'est pas chargé). .env.local le surcharge normalement.
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080").replace(/\/+$/, "");

const TOKEN_KEY = "bc_access_token";
const PRINCIPAL_KEY = "bc_principal";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string): void {
  if (typeof window !== "undefined") window.localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(PRINCIPAL_KEY);
  }
}

/** E-mail utilisé au login (identité affichée dans l'UI — jamais inventée). */
export function getPrincipal(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(PRINCIPAL_KEY);
}
function setPrincipal(principal: string): void {
  if (typeof window !== "undefined") window.localStorage.setItem(PRINCIPAL_KEY, principal);
}

export class ApiError extends Error {
  status: number;
  title: string;
  detail?: string;
  constructor(status: number, title: string, detail?: string) {
    super(detail || title);
    this.status = status;
    this.title = title;
    this.detail = detail;
  }
}

async function toError(res: Response): Promise<ApiError> {
  let title = res.statusText || "Erreur";
  let detail: string | undefined;
  try {
    const data = await res.json();
    title = data.title || title;
    detail = data.detail;
  } catch {
    /* corps non-JSON */
  }
  return new ApiError(res.status, title, detail);
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = true, headers, body, ...rest } = options;
  const h = new Headers(headers);
  if (body && !h.has("Content-Type")) h.set("Content-Type", "application/json");
  if (auth) {
    const token = getToken();
    if (token) h.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${API_BASE}${path}`, { ...rest, body, headers: h });
  if (res.status === 401 && auth) {
    clearToken();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("bc:session-expired"));
    }
  }
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

// ─── Types alignés sur le backend ─────────────────────────────────────────

export type Organisation = {
  organizationId: string;
  organizationCode: string;
  displayName: string;
  services: string[];
};

export type LoginResult = {
  accessToken: string;
  tokenType?: string;
  expiresInSeconds: number;
  authorities: string[];
  organisations: Organisation[];
  owner: boolean;
};

export type Me = {
  tenantId: string;
  actorId: string | null;
  permissions: string[];
  owner: boolean;
  /** Identifiant développeur BC stable — valeur de X-BC-Client-Id. */
  developerId: string;
  email: string;
  plan: string;
  /** Nom de l'entreprise du développeur (navbar) ; null tant qu'elle n'est pas encore choisie. */
  entrepriseNom: string | null;
};

// ─── Appels auth ──────────────────────────────────────────────────────────

/** POST /v1/auth/login — connexion (public). Stocke le token + l'identité en cas de succès. */
export async function login(principal: string, password: string): Promise<LoginResult> {
  const result = await apiFetch<LoginResult>("/v1/auth/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify({ principal, password }),
  });
  setToken(result.accessToken);
  setPrincipal(principal);
  return result;
}

/** GET /v1/auth/me — profil courant (Bearer). */
export function me(): Promise<Me> {
  return apiFetch<Me>("/v1/auth/me");
}

export function logout(): void {
  clearToken();
}

// ─── Inscription développeur ──────────────────────────────────────────────
// POST /v1/registration crée le compte kernel + compte développeur local.
// Aucune clé API n'est émise : le développeur se connecte, crée une entreprise,
// puis génère une clé scopée à cette entreprise.

export type InscriptionResponse = {
  plan: string;
  message: string;
  /** Adresse @yowyob.com à utiliser pour se connecter — l'e-mail personnel ne le permet pas. */
  identifiantConnexion?: string | null;
};

/** POST /v1/registration — crée un compte développeur (public). `entreprise` deviendra son organisation
 *  kernel unique (thème « Entreprise ») — provisionnée au premier appel authentifié après connexion.
 *
 *  Aucun plan n'est transmis : le backend force le plan gratuit pour tout nouveau compte. Un plan payant
 *  s'obtient uniquement via upgradePlan() + paiement confirmé. */
export function registerDeveloper(
  firstName: string,
  lastName: string,
  email: string,
  password: string,
  entreprise: string
): Promise<InscriptionResponse> {
  return apiFetch<InscriptionResponse>("/v1/registration", {
    method: "POST",
    auth: false,
    body: JSON.stringify({ firstName, lastName, email, password, entreprise }),
  });
}

// ─── Entreprise du développeur (une seule, = organisation kernel) ──────────
// Le frontend appelle getEnterpriseStatus() juste après le login pour savoir si l'entreprise est déjà
// fixée, si un choix est requis parmi les organisations kernel existantes, ou si un nom doit être fourni.

export type EnterpriseOption = { organizationId: string; code: string; nom: string };

export type EnterpriseStatus = {
  /** DEFINIE (rien à faire) | CHOIX_REQUIS (proposer `options`) | NOM_REQUIS (demander un nom). */
  etat: "DEFINIE" | "CHOIX_REQUIS" | "NOM_REQUIS";
  nom: string | null;
  organizationId: string | null;
  options: EnterpriseOption[];
};

/** GET /v1/enterprise/status — état de l'entreprise du développeur courant (Bearer). */
export function getEnterpriseStatus(): Promise<EnterpriseStatus> {
  return apiFetch<EnterpriseStatus>("/v1/enterprise/status");
}

/** POST /v1/enterprise/select — rattache une organisation kernel déjà possédée (développeur existant). */
export function selectEnterprise(organizationId: string, nom: string): Promise<EnterpriseStatus> {
  return apiFetch<EnterpriseStatus>("/v1/enterprise/select", {
    method: "POST",
    body: JSON.stringify({ organizationId, nom }),
  });
}

/** POST /v1/enterprise/provision — crée une organisation kernel toute neuve pour ce nom. */
export function provisionEnterprise(nom: string): Promise<EnterpriseStatus> {
  return apiFetch<EnterpriseStatus>("/v1/enterprise/provision", {
    method: "POST",
    body: JSON.stringify({ nom }),
  });
}

// ─── Clés API par entreprise (console développeur, JWT) ─────────────────────
// Une seule clé ACTIVE par entreprise. X-BC-Client-Id = developerId (GET /v1/auth/me).

/** Clé API d'une entreprise. `apiKey` = secret complet (visible par le propriétaire) ; null si créée
 *  avant l'activation du stockage chiffré (non ré-affichable, régénérer pour l'obtenir). */
export type BusinessApiKey = {
  id: string;
  name: string;
  status: "ACTIVE" | "REVOKED";
  createdAt: string | null;
  lastUsedAt: string | null;
  entrepriseId: string;
  apiKey: string | null;
};

/** Clé fraîchement créée — le secret (`apiKey`) n'est renvoyé qu'ici, une seule fois. */
export type BusinessApiKeyCreated = {
  id: string;
  apiKey: string;
  name: string;
  entrepriseId: string;
};

/** GET /v1/applications/{businessId}/api-keys — clé de l'entreprise (Bearer). */
export function getBusinessApiKey(businessId: string): Promise<BusinessApiKey> {
  return apiFetch<BusinessApiKey>(`/v1/applications/${encodeURIComponent(businessId)}/api-keys`);
}

/** POST /v1/applications/{businessId}/api-keys — crée une clé. Secret affiché une seule fois. */
export function createBusinessApiKey(businessId: string, name?: string): Promise<BusinessApiKeyCreated> {
  return apiFetch<BusinessApiKeyCreated>(`/v1/applications/${encodeURIComponent(businessId)}/api-keys`, {
    method: "POST",
    body: JSON.stringify({ name: name && name.trim() ? name.trim() : null }),
  });
}

/** PATCH /v1/applications/{businessId}/api-keys — renomme la clé active. */
export function renameBusinessApiKey(businessId: string, name: string): Promise<BusinessApiKey> {
  return apiFetch<BusinessApiKey>(`/v1/applications/${encodeURIComponent(businessId)}/api-keys`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

/** POST /v1/applications/{businessId}/api-keys:revoke — révocation immédiate. */
export function revokeBusinessApiKey(businessId: string): Promise<BusinessApiKey> {
  return apiFetch<BusinessApiKey>(
    `/v1/applications/${encodeURIComponent(businessId)}/api-keys:revoke`,
    { method: "POST" }
  );
}

// ─── Tableau de bord d'usage (console développeur, JWT) ─────────────────────

export type UsagePoint = { jour: string; total: number };

export type TopOperation = { nom: string; total: number };

export type TopApplication = { applicationId: string; nom: string; total: number };

export type ActiviteItem = {
  applicationId: string;
  applicationNom: string;
  operationNom: string;
  statut: string;
  creeLe: string;
};

export type Dashboard = {
  plan: string;
  quotaMensuel: number;
  requetesRestantes: number;
  bloque: boolean;
  requetesCeMois: number;
  requetesAujourdhui: number;
  erreursAujourdhui: number;
  tauxErreur: number;
  sparkline: UsagePoint[];
  nombreApplications: number;
  nombreClesActives: number;
  /** Clés API révoquées, toutes applications confondues. */
  nombreClesRevoquees: number;
  /** Temps de réponse moyen (ms) sur 30 jours — null si aucune requête sur la période. */
  tempsReponseMoyenMs: number | null;
  topOperations: TopOperation[];
  topApplications: TopApplication[];
  activiteRecente: ActiviteItem[];
};

/** GET /v1/dashboard — synthèse d'usage + métriques agrégées (Bearer). */
export function getDashboard(): Promise<Dashboard> {
  return apiFetch<Dashboard>("/v1/dashboard");
}

/**
 * GET /v1/dashboard/sparkline?jours=N — courbe d'usage sur une fenêtre choisie (sélecteur de période).
 * Granularité réelle journalière (nos compteurs n'ont pas de grain horaire) — n'affecte jamais le quota
 * mensuel, toujours calculé sur le mois calendaire réel par GET /v1/dashboard.
 */
export function getSparkline(jours: number): Promise<UsagePoint[]> {
  return apiFetch<UsagePoint[]>(`/v1/dashboard/sparkline?jours=${jours}`);
}

// ─── Plans & facturation ────────────────────────────────────────────────────

export type Plan = {
  code: string;
  /** Nom affiché du forfait ; vaut le code si l'administrateur n'en a pas défini. */
  libelle?: string;
  quotaMensuel: number;
  illimite: boolean;
  prixMensuel: number;
  devise: string;
  /** Nombre d'applications autorisées (-1 = illimité) — paramétré par l'administrateur. */
  applicationsMax?: number;
  applicationsIllimitees?: boolean;
};

/** GET /v1/plans — catalogue des plans (public). */
export function getPlans(): Promise<Plan[]> {
  return apiFetch<Plan[]>("/v1/plans", { auth: false });
}

export type UpgradeResult = {
  plan: string;
  statut: "CONFIRME" | "EN_ATTENTE" | "REFUSE";
  urlPaiement: string | null;
  reference: string | null;
};

/**
 * POST /v1/plan/upgrade — ouvre le paiement mobile money du passage vers `targetPlan` (Bearer).
 * `payerReference` = numéro Orange/MTN Money du payeur. Le paiement étant asynchrone, la réponse est
 * généralement `EN_ATTENTE` avec `urlPaiement` (redirection MyCoolPay) ; l'activation se fait au retour
 * via {@link finalizePlan}.
 */
/** Modes de règlement acceptés par la passerelle (mobile money ou carte bancaire). */
export type ModePaiement = "MOBILE_MONEY" | "CARD";

/** `payerReference` (numéro mobile money) n'est requis que pour MOBILE_MONEY. */
export function upgradePlan(
  targetPlan: string,
  payerReference: string | null,
  paymentMethod: ModePaiement = "MOBILE_MONEY"
): Promise<UpgradeResult> {
  return apiFetch<UpgradeResult>("/v1/plan/upgrade", {
    method: "POST",
    body: JSON.stringify({ targetPlan, payerReference, paymentMethod }),
  });
}

/**
 * POST /v1/plan/finalize — interroge le kernel sur l'issue du dernier paiement en attente et active le
 * plan si le paiement mobile money est confirmé (Bearer). Renvoie `CONFIRME` / `EN_ATTENTE` / `REFUSE`.
 */
export function finalizePlan(): Promise<UpgradeResult> {
  return apiFetch<UpgradeResult>("/v1/plan/finalize", { method: "POST" });
}

// ─── Types métier & Entreprises ─────────────────────────────────────────────

export type BusinessType = {
  id: string;
  tenantId: string;
  businessDomainId: string | null;
  code: string;
  nom: string;
  statut: "BROUILLON" | "PUBLIE" | "ARCHIVE";
};

/** GET /v1/business-types — types métier du tenant courant (Bearer). Privés au tenant (RLS) — jamais partagés entre développeurs. */
export function listBusinessTypes(): Promise<BusinessType[]> {
  return apiFetch<BusinessType[]>("/v1/business-types");
}

/** GET /v1/business-types/{typeId} — un type métier. */
export function getBusinessType(typeId: string): Promise<BusinessType> {
  return apiFetch<BusinessType>(`/v1/business-types/${encodeURIComponent(typeId)}`);
}

/** POST /v1/business-types — crée un type métier en BROUILLON. */
export function createBusinessType(
  code: string,
  nom: string,
  domainCode?: string,
  domainNom?: string
): Promise<BusinessType> {
  return apiFetch<BusinessType>("/v1/business-types", {
    method: "POST",
    body: JSON.stringify({ code, nom, domainCode, domainNom }),
  });
}

/** POST /v1/business-types/{typeId}/publish — BROUILLON → PUBLIE. */
export function publishBusinessType(typeId: string): Promise<BusinessType> {
  return apiFetch<BusinessType>(`/v1/business-types/${encodeURIComponent(typeId)}/publish`, { method: "POST" });
}

/** POST /v1/business-types/{typeId}/archive — PUBLIE → ARCHIVE. */
export function archiveBusinessType(typeId: string): Promise<BusinessType> {
  return apiFetch<BusinessType>(`/v1/business-types/${encodeURIComponent(typeId)}/archive`, { method: "POST" });
}

export type BusinessTypeVersion = {
  id: string;
  typeMetierId: string;
  numero: number;
  immuable: boolean;
  publieeLe: string | null;
  libelle: string;
};

/** GET /v1/business-types/{typeId}/versions — versions d'un type (Bearer). */
export function listBusinessTypeVersions(typeId: string): Promise<BusinessTypeVersion[]> {
  return apiFetch<BusinessTypeVersion[]>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions`
  );
}

/** GET /v1/business-types/{typeId}/versions/{n} — une version précise. */
export function getBusinessTypeVersion(typeId: string, numero: number): Promise<BusinessTypeVersion> {
  return apiFetch<BusinessTypeVersion>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}`
  );
}

/** POST /v1/business-types/{typeId}/versions — crée la version suivante (numérotation auto). */
export function createBusinessTypeVersion(typeId: string): Promise<BusinessTypeVersion> {
  return apiFetch<BusinessTypeVersion>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions`,
    { method: "POST" }
  );
}

/** POST /v1/business-types/{typeId}/versions/{n}/publish — verrouille et rend la version utilisable. */
export function publishBusinessTypeVersion(typeId: string, numero: number): Promise<BusinessTypeVersion> {
  return apiFetch<BusinessTypeVersion>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/publish`,
    { method: "POST" }
  );
}

export type ConfigParam = {
  id: string;
  cle: string;
  valeur: string;
  verrouille: boolean;
  portee: "TYPE" | "ENTREPRISE";
};

/** GET /v1/business-types/{typeId}/versions/{n}/config — paramètres de configuration de la version. */
export function listConfigParams(typeId: string, numero: number): Promise<ConfigParam[]> {
  return apiFetch<ConfigParam[]>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/config`
  );
}

/** POST /v1/business-types/{typeId}/versions/{n}/config — définit un paramètre (clé/valeur/verrouillage). */
export function defineConfigParam(
  typeId: string,
  numero: number,
  cle: string,
  valeur: string,
  verrouille: boolean
): Promise<ConfigParam> {
  return apiFetch<ConfigParam>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/config`,
    { method: "POST", body: JSON.stringify({ cle, valeur, verrouille }) }
  );
}

// ─── Offres (brique 2) ──────────────────────────────────────────────────────

export type FormePrix = "FIXE" | "GRATUIT" | "SUR_DEVIS";
export type TypeCapacite = "STOCKABLE" | "PLANIFIABLE" | "RESERVABLE" | "RECURRENT";

export const CATALOGUE_FORMES_PRIX: FormePrix[] = ["FIXE", "GRATUIT", "SUR_DEVIS"];
export const TOUTES_CAPACITES: TypeCapacite[] = ["STOCKABLE", "PLANIFIABLE", "RESERVABLE", "RECURRENT"];
/** Seule STOCKABLE est réellement supportée aujourd'hui — les 3 autres échouent en 422. */
export const CAPACITES_SUPPORTEES: TypeCapacite[] = ["STOCKABLE"];

export type Capacite = { id: string; type: TypeCapacite; active: boolean };

export type Offre = {
  id: string;
  versionTypeId: string;
  nom: string;
  formePrix: FormePrix;
  prix: number | null;
  capacites: Capacite[];
};

export type OffreInput = {
  nom: string;
  formePrix: FormePrix;
  prix: number | null;
  capacites: TypeCapacite[];
};

function offresPath(typeId: string, numero: number): string {
  return `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/offers`;
}

/** GET .../offers — offres déclarées sur la version. */
export function listOffres(typeId: string, numero: number): Promise<Offre[]> {
  return apiFetch<Offre[]>(offresPath(typeId, numero));
}

/** POST .../offers — déclare une offre. */
export function createOffre(typeId: string, numero: number, input: OffreInput): Promise<Offre> {
  return apiFetch<Offre>(offresPath(typeId, numero), { method: "POST", body: JSON.stringify(input) });
}

/** PUT .../offers/{offerId} — modifie une offre. */
export function updateOffre(
  typeId: string,
  numero: number,
  offerId: string,
  input: OffreInput
): Promise<Offre> {
  return apiFetch<Offre>(`${offresPath(typeId, numero)}/${encodeURIComponent(offerId)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** DELETE .../offers/{offerId} — 409 si un produit kernel est déjà mappé sur l'offre. */
export function deleteOffre(typeId: string, numero: number, offerId: string): Promise<void> {
  return apiFetch<void>(`${offresPath(typeId, numero)}/${encodeURIComponent(offerId)}`, { method: "DELETE" });
}

// ─── Rôles métier (brique 3a) ───────────────────────────────────────────────

export type CategorieActeur = "OPERATEUR" | "BENEFICIAIRE";

export type RoleMetier = {
  id: string;
  versionTypeId: string;
  code: string;
  categorie: CategorieActeur;
};

function rolesPath(typeId: string, numero: number): string {
  return `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/roles`;
}

/** GET .../roles — rôles métier déclarés sur la version. */
export function listRoles(typeId: string, numero: number): Promise<RoleMetier[]> {
  return apiFetch<RoleMetier[]>(rolesPath(typeId, numero));
}

/** POST .../roles — déclare un rôle (catégorie immuable après création). */
export function createRole(
  typeId: string,
  numero: number,
  code: string,
  categorie: CategorieActeur
): Promise<RoleMetier> {
  return apiFetch<RoleMetier>(rolesPath(typeId, numero), {
    method: "POST",
    body: JSON.stringify({ code, categorie }),
  });
}

/** PUT .../roles/{roleId} — ne modifie que le code ; la catégorie ne se change jamais. */
export function updateRole(typeId: string, numero: number, roleId: string, code: string): Promise<RoleMetier> {
  return apiFetch<RoleMetier>(`${rolesPath(typeId, numero)}/${encodeURIComponent(roleId)}`, {
    method: "PUT",
    body: JSON.stringify({ code }),
  });
}

/** DELETE .../roles/{roleId} — 409 si des acteurs actifs référencent encore ce rôle. */
export function deleteRole(typeId: string, numero: number, roleId: string): Promise<void> {
  return apiFetch<void>(`${rolesPath(typeId, numero)}/${encodeURIComponent(roleId)}`, { method: "DELETE" });
}

// ─── Règles (brique 4) — deux portées : Type et Entreprise ──────────────────

export type Declencheur =
  | "AVANT_OPERATION"
  | "APRES_OPERATION"
  | "AVANT_VENTE"
  | "APRES_VENTE"
  | "AVANT_ENCAISSEMENT"
  | "APRES_ENCAISSEMENT"
  | "AVANT_RESERVATION"
  | "AVANT_LIVRAISON";

export type Effet = "BLOQUER" | "EXIGER" | "VALIDER" | "AJUSTER" | "ALERTER" | "DEROGER";

export const CATALOGUE_DECLENCHEURS: Declencheur[] = [
  "AVANT_OPERATION",
  "APRES_OPERATION",
  "AVANT_VENTE",
  "APRES_VENTE",
  "AVANT_ENCAISSEMENT",
  "APRES_ENCAISSEMENT",
  "AVANT_RESERVATION",
  "AVANT_LIVRAISON",
];

export const CATALOGUE_EFFETS: Effet[] = ["BLOQUER", "EXIGER", "VALIDER", "AJUSTER", "ALERTER", "DEROGER"];

/** Avertissements réels (vérifiés dans le code) à afficher à côté du sélecteur d'effet — ces deux
 * effets ne se comportent pas comme leur nom le laisse penser. */
export const AVERTISSEMENTS_EFFET: Partial<Record<Effet, string>> = {
  EXIGER: "EXIGER bloque toujours, sans exception : aucun rôle ne peut le déroger et aucun document "
    + "n'est réellement exigé. Utilisez DEROGER si vous voulez permettre une dérogation.",
  AJUSTER: "AJUSTER trace l'intention (audit) mais n'applique aujourd'hui aucune correction automatique "
    + "sur la donnée.",
};

/** Les 4 types de condition réellement interprétés par le moteur (EvaluateurConditionN1) — tout
 * autre texte est accepté par le backend (201) mais ne se déclenche jamais, silencieusement.
 * D'où l'obligation de sélecteurs structurés côté UI, jamais un champ condition en texte libre. */
export type TypeCondition = "TOUJOURS_VRAI" | "CATEGORIE_EGALE" | "MONTANT_SUPERIEUR" | "MONTANT_INFERIEUR";

export const CATALOGUE_CONDITIONS: TypeCondition[] = [
  "TOUJOURS_VRAI",
  "CATEGORIE_EGALE",
  "MONTANT_SUPERIEUR",
  "MONTANT_INFERIEUR",
];

export type RegleMetier = {
  id: string;
  declencheur: Declencheur;
  condition: string;
  effet: Effet;
  rolesAutorisesADeroger: string[];
  portee: "TYPE" | "ENTREPRISE";
};

export type RegleInput = {
  declencheur: Declencheur;
  condition: string;
  effet: Effet;
  rolesAutorisesADeroger: string[];
};

/** Construit la condition N1 "TYPE:param=valeur" attendue par le moteur, depuis des champs structurés. */
export function formatCondition(type: TypeCondition, parametre?: string, valeur?: string): string {
  if (type === "TOUJOURS_VRAI") return "TOUJOURS_VRAI";
  return `${type}:${parametre ?? ""}=${valeur ?? ""}`;
}

/** Décompose une condition N1 existante en champs structurés, pour pré-remplir un formulaire d'édition. */
export function parseCondition(condition: string): { type: TypeCondition; parametre: string; valeur: string } {
  if (condition === "TOUJOURS_VRAI") return { type: "TOUJOURS_VRAI", parametre: "", valeur: "" };
  const idxColon = condition.indexOf(":");
  const type = (idxColon >= 0 ? condition.slice(0, idxColon) : condition) as TypeCondition;
  const reste = idxColon >= 0 ? condition.slice(idxColon + 1) : "";
  const idxEq = reste.indexOf("=");
  const parametre = idxEq >= 0 ? reste.slice(0, idxEq) : reste;
  const valeur = idxEq >= 0 ? reste.slice(idxEq + 1) : "";
  return { type, parametre, valeur };
}

/** GET .../versions/{n}/rules — règles de Type. */
export function listRulesForVersion(typeId: string, numero: number): Promise<RegleMetier[]> {
  return apiFetch<RegleMetier[]>(`/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/rules`);
}

/** POST .../versions/{n}/rules — déclare une règle de Type. */
export function createRuleForVersion(typeId: string, numero: number, input: RegleInput): Promise<RegleMetier> {
  return apiFetch<RegleMetier>(`/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/rules`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** PUT .../versions/{n}/rules/{ruleId} — modifie une règle de Type. */
export function updateRuleForVersion(
  typeId: string,
  numero: number,
  ruleId: string,
  input: RegleInput
): Promise<RegleMetier> {
  return apiFetch<RegleMetier>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/rules/${encodeURIComponent(ruleId)}`,
    { method: "PUT", body: JSON.stringify(input) }
  );
}

/** DELETE .../versions/{n}/rules/{ruleId} — supprime une règle de Type. */
export function deleteRuleForVersion(typeId: string, numero: number, ruleId: string): Promise<void> {
  return apiFetch<void>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/rules/${encodeURIComponent(ruleId)}`,
    { method: "DELETE" }
  );
}

/** GET /v1/applications/{businessId}/rules — règles locales (surcharge/complément d'entreprise). */
export function listRulesForBusiness(businessId: string): Promise<RegleMetier[]> {
  return apiFetch<RegleMetier[]>(`/v1/applications/${encodeURIComponent(businessId)}/rules`);
}

/** POST /v1/applications/{businessId}/rules — déclare une règle locale. */
export function createRuleForBusiness(businessId: string, input: RegleInput): Promise<RegleMetier> {
  return apiFetch<RegleMetier>(`/v1/applications/${encodeURIComponent(businessId)}/rules`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** PUT /v1/applications/{businessId}/rules/{ruleId} — modifie une règle locale. */
export function updateRuleForBusiness(
  businessId: string,
  ruleId: string,
  input: RegleInput
): Promise<RegleMetier> {
  return apiFetch<RegleMetier>(
    `/v1/applications/${encodeURIComponent(businessId)}/rules/${encodeURIComponent(ruleId)}`,
    { method: "PUT", body: JSON.stringify(input) }
  );
}

/** DELETE /v1/applications/{businessId}/rules/{ruleId} — supprime une règle locale. */
export function deleteRuleForBusiness(businessId: string, ruleId: string): Promise<void> {
  return apiFetch<void>(`/v1/applications/${encodeURIComponent(businessId)}/rules/${encodeURIComponent(ruleId)}`, {
    method: "DELETE",
  });
}

// ─── Opérations (brique 5) ──────────────────────────────────────────────────
// Mode différé volontairement non exposé ici (décision chantier 1) : aucun consumer Kafka ne
// relance une opération différée aujourd'hui — elle resterait EN_COURS indéfiniment.

export type TypeEtape =
  | "VERIFIER_STOCK"
  | "ENGAGER_STOCK"
  | "EVALUER_REGLES"
  | "ENREGISTRER_VENTE"
  | "ENCAISSER"
  | "EMETTRE_EVENEMENT"
  | "ATTACHER_DOCUMENT";

export const CATALOGUE_ETAPES: TypeEtape[] = [
  "VERIFIER_STOCK",
  "ENGAGER_STOCK",
  "EVALUER_REGLES",
  "ENREGISTRER_VENTE",
  "ENCAISSER",
  "EMETTRE_EVENEMENT",
  "ATTACHER_DOCUMENT",
];

export type EtapeOperationInput = { ordre: number; typeEtape: TypeEtape };

export type DefinitionOperation = {
  id: string;
  nom: string;
  roleDeclencheur: string | null;
  declencheurRegles: Declencheur;
  differe: boolean;
  etapes: EtapeOperationInput[];
};

/** POST .../versions/{n}/operations — déclare une opération immédiate (differe toujours false ici). */
export function createOperation(
  typeId: string,
  numero: number,
  nom: string,
  roleDeclencheur: string,
  declencheurRegles: Declencheur,
  etapes: EtapeOperationInput[]
): Promise<DefinitionOperation> {
  return apiFetch<DefinitionOperation>(
    `/v1/business-types/${encodeURIComponent(typeId)}/versions/${numero}/operations`,
    {
      method: "POST",
      body: JSON.stringify({ nom, roleDeclencheur, declencheurRegles, differe: false, etapes }),
    }
  );
}

/** GET /v1/applications/{businessId}/operations — opérations de la version épinglée (lecture seule ici :
 * l'exécution reste un acte runtime piloté par l'application terminale, pas par la console). */
export function listOperations(businessId: string): Promise<DefinitionOperation[]> {
  return apiFetch<DefinitionOperation[]>(`/v1/applications/${encodeURIComponent(businessId)}/operations`);
}

// ─── Configuration — niveau Entreprise (brique 7, surcharge locale) ─────────

/** GET /v1/applications/{businessId}/config — surcharges locales de configuration. */
export function listBusinessConfigParams(businessId: string): Promise<ConfigParam[]> {
  return apiFetch<ConfigParam[]>(`/v1/applications/${encodeURIComponent(businessId)}/config`);
}

/** PUT /v1/applications/{businessId}/config/{cle} — surcharge un paramètre (404 si absent au Type,
 * 409 PARAMETRE_VERROUILLE si verrouillé). */
export function overrideBusinessConfigParam(
  businessId: string,
  cle: string,
  valeur: string
): Promise<ConfigParam> {
  return apiFetch<ConfigParam>(
    `/v1/applications/${encodeURIComponent(businessId)}/config/${encodeURIComponent(cle)}`,
    { method: "PUT", body: JSON.stringify({ valeur }) }
  );
}

// ─── Acteurs métier (brique 3b) — rattachement personne ↔ rôle ↔ entreprise ─

export type ActeurMetier = {
  id: string;
  entrepriseId: string;
  roleMetierId: string;
  acteurKernelId: string;
  valideDepuis: string | null;
  valideJusqua: string | null;
};

function acteursPath(businessId: string): string {
  return `/v1/applications/${encodeURIComponent(businessId)}/actors`;
}

/** GET .../actors — acteurs rattachés à l'entreprise. */
export function listActeurs(businessId: string): Promise<ActeurMetier[]> {
  return apiFetch<ActeurMetier[]>(acteursPath(businessId));
}

/** POST .../actors — rattache un acteur déjà connu (acteurKernelId pour OPERATEUR, identifiantPersonne
 * pour BENEFICIAIRE — jamais les deux, cf. RG-04). */
export function rattacherActeur(
  businessId: string,
  roleMetierId: string,
  acteurKernelId: string | null,
  identifiantPersonne: string | null
): Promise<ActeurMetier> {
  return apiFetch<ActeurMetier>(acteursPath(businessId), {
    method: "POST",
    body: JSON.stringify({ roleMetierId, acteurKernelId, identifiantPersonne }),
  });
}

/** PUT .../actors/{actorId} — change le rôle d'un acteur (détache + recrée côté backend, action unique côté UI). */
export function modifierRoleActeur(
  businessId: string,
  actorId: string,
  roleMetierId: string
): Promise<ActeurMetier> {
  return apiFetch<ActeurMetier>(`${acteursPath(businessId)}/${encodeURIComponent(actorId)}`, {
    method: "PUT",
    body: JSON.stringify({ roleMetierId }),
  });
}

/** DELETE .../actors/{actorId} — détache l'acteur de l'entreprise. */
export function detacherActeur(businessId: string, actorId: string): Promise<void> {
  return apiFetch<void>(`${acteursPath(businessId)}/${encodeURIComponent(actorId)}`, { method: "DELETE" });
}

// ─── Transactions (brique 6) — lecture directe du kernel, jamais stockées ───

export type Transaction = {
  transactionKernelId: string;
  montant: number | null;
  devise: string | null;
  statut: string;
  date: string | null;
  montantPaye: number | null;
};

export type TransactionPage = {
  content: Transaction[];
  pageInfo: { page: number; size: number; total: number };
};

/** GET .../transactions — `pageInfo.total` ne reflète que la page courante côté backend (bug connu) :
 * n'implémenter qu'un "charger plus", jamais une numérotation de pages fiable dessus. */
export function listTransactions(businessId: string, page = 0, size = 20): Promise<TransactionPage> {
  return apiFetch<TransactionPage>(
    `/v1/applications/${encodeURIComponent(businessId)}/transactions?page=${page}&size=${size}`
  );
}

/** GET /v1/applications/{businessId}/traces/{traceId} — suit une trace précise (opération différée). */
export function getTrace(businessId: string, traceId: string): Promise<OperationTrace> {
  return apiFetch<OperationTrace>(
    `/v1/applications/${encodeURIComponent(businessId)}/traces/${encodeURIComponent(traceId)}`
  );
}

export type CycleVie = "ACTIVE" | "SUSPENDUE" | "FERMEE";

export type Application = {
  id: string;
  nom: string;
  typeId: string;
  versionNumber: number;
  organizationId: string | null;
  cycleVie: CycleVie;
};

export type CreateApplicationRequest = {
  typeId: string;
  versionNumber: number;
  nom: string;
};

/** GET /v1/applications — applications du tenant courant (Bearer). */
export function listApplications(): Promise<Application[]> {
  return apiFetch<Application[]>("/v1/applications");
}

/** POST /v1/applications — crée une application (Bearer). */
export function createApplication(req: CreateApplicationRequest): Promise<Application> {
  return apiFetch<Application>("/v1/applications", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

/** GET /v1/applications/{id} — une application précise (Bearer). */
export function getApplication(id: string): Promise<Application> {
  return apiFetch<Application>(`/v1/applications/${encodeURIComponent(id)}`);
}

/** PUT /v1/applications/{id} — renomme l'application (Bearer). */
export function renameApplication(id: string, nom: string): Promise<Application> {
  return apiFetch<Application>(`/v1/applications/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ nom }),
  });
}

/** DELETE /v1/applications/{id} — archive (ferme définitivement) l'application (Bearer). */
export function archiveApplication(id: string): Promise<void> {
  return apiFetch<void>(`/v1/applications/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** POST /v1/applications/{id}/approve — approuve l'organisation kernel de l'application (Bearer). */
export function approveApplication(id: string): Promise<Application> {
  return apiFetch<Application>(`/v1/applications/${encodeURIComponent(id)}/approve`, { method: "POST" });
}

/** PUT /v1/applications/{id}/lifecycle — suspend, ferme ou rouvre l'application (Bearer). */
export function changeLifecycle(id: string, cycleVie: CycleVie): Promise<Application> {
  return apiFetch<Application>(`/v1/applications/${encodeURIComponent(id)}/lifecycle`, {
    method: "PUT",
    body: JSON.stringify({ cycleVie }),
  });
}

// ─── Contrat technique (URLs de callback + clé publique) ────────────────────

export type Contract = {
  entrepriseId: string;
  clePublique: string;
  callbackUrl: string | null;
  successUrl: string | null;
  errorUrl: string | null;
  cancelUrl: string | null;
  mettreAJourLe: string | null;
};

export type ContractInput = {
  callbackUrl?: string | null;
  successUrl?: string | null;
  errorUrl?: string | null;
  cancelUrl?: string | null;
};

/** GET /v1/applications/{id}/contract — contrat technique de l'application (Bearer). */
export function getContract(id: string): Promise<Contract> {
  return apiFetch<Contract>(`/v1/applications/${encodeURIComponent(id)}/contract`);
}

/** PUT /v1/applications/{id}/contract — remplace les URLs du contrat (les absentes sont effacées). */
export function updateContract(id: string, input: ContractInput): Promise<Contract> {
  return apiFetch<Contract>(`/v1/applications/${encodeURIComponent(id)}/contract`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

// ─── Profil (fiche produit : identité et branding de l'application) ─────────

export type Environnement = "DEVELOPPEMENT" | "TEST" | "PRODUCTION";

export type Profile = {
  entrepriseId: string;
  description: string | null;
  logoUrl: string | null;
  couleur: string | null;
  supportEmail: string | null;
  siteWebUrl: string | null;
  environnement: Environnement;
  mettreAJourLe: string | null;
};

export type ProfileInput = {
  description?: string | null;
  logoUrl?: string | null;
  couleur?: string | null;
  supportEmail?: string | null;
  siteWebUrl?: string | null;
  environnement?: Environnement | null;
};

/** GET /v1/applications/{id}/profile — profil de l'application (Bearer). */
export function getProfile(id: string): Promise<Profile> {
  return apiFetch<Profile>(`/v1/applications/${encodeURIComponent(id)}/profile`);
}

/** PUT /v1/applications/{id}/profile — met à jour le profil de l'application (Bearer). */
export function updateProfile(id: string, input: ProfileInput): Promise<Profile> {
  return apiFetch<Profile>(`/v1/applications/${encodeURIComponent(id)}/profile`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

// ─── Traces d'opération (Audit) ─────────────────────────────────────────────

export type StatutTrace = "EN_COURS" | "COMPLETEE" | "COMPENSEE";

export type OperationTrace = {
  id: string;
  operationNom: string;
  cleIdempotence: string | null;
  transactionKernelId: string | null;
  statut: StatutTrace;
  creeLe: string | null;
  resoluLe: string | null;
};

/** GET /v1/applications/{businessId}/traces — traces d'opérations (Bearer). */
export function listTraces(businessId: string): Promise<OperationTrace[]> {
  return apiFetch<OperationTrace[]>(`/v1/applications/${encodeURIComponent(businessId)}/traces`);
}

// ─── Journal détaillé des requêtes (Audit / Requêtes) ────────────────────────
// Trois catégories réelles : KNL_CORE (Business Core → Kernel), BUSINESS_CORE (clé API → Business
// Core) et APP (requêtes propres du backend du développeur, rapportées via /v1/telemetry/requests).
// Seules KNL_CORE et BUSINESS_CORE (runtime) sont facturables.

/** Catégorie brute stockée côté backend (valeur d'une ligne). Côté dev, KNL_CORE et BUSINESS_CORE sont
 * présentées comme une seule et même chose (« API Business Core ») — le Kernel n'est jamais distingué. */
export type CategorieRequete = "KNL_CORE" | "BUSINESS_CORE" | "APP";
/** Buckets exposés au développeur : « API » (tout ce qui consomme Business Core) ou « APP » (requêtes propres). */
export type BucketRequete = "API" | "APP";
export type PeriodeRequete = "JOUR" | "SEMAINE" | "MOIS";
export type StatutRequete = "OK" | "ERREUR";

export type RequeteLog = {
  id: string;
  categorie: CategorieRequete;
  methode: string;
  endpoint: string;
  statutHttp: number;
  dureeMs: number;
  facturable: boolean;
  creeLe: string;
};

export type RequeteLogPage = {
  items: RequeteLog[];
  total: number;
  page: number;
  taille: number;
};

export type RequeteFiltres = {
  /** null = tout ; "API" = requêtes consommant Business Core ; "APP" = requêtes propres de l'app. */
  categorie?: BucketRequete | null;
  /** null = toutes les applications ; sinon filtre sur une application précise. */
  applicationId?: string | null;
  methode?: string | null;
  periode?: PeriodeRequete | null;
  statut?: StatutRequete | null;
  facturable?: boolean | null;
  recherche?: string | null;
};

/** GET /v1/requetes — journal détaillé, filtrable (application/bucket/méthode/période/statut), paginé (Bearer). */
export function listRequetes(
  filtres: RequeteFiltres = {},
  page: number = 0,
  taille: number = 25
): Promise<RequeteLogPage> {
  const params = new URLSearchParams();
  if (filtres.applicationId) params.set("applicationId", filtres.applicationId);
  if (filtres.categorie) params.set("categorie", filtres.categorie);
  if (filtres.methode) params.set("methode", filtres.methode);
  if (filtres.periode) params.set("periode", filtres.periode);
  if (filtres.statut) params.set("statut", filtres.statut);
  if (filtres.facturable != null) params.set("facturable", String(filtres.facturable));
  params.set("page", String(page));
  params.set("taille", String(taille));
  return apiFetch<RequeteLogPage>(`/v1/requetes?${params.toString()}`).then((res) => {
    if (!filtres.recherche || !filtres.recherche.trim()) return res;
    const terme = filtres.recherche.trim().toLowerCase();
    const items = res.items.filter((r) => r.endpoint.toLowerCase().includes(terme));
    return { ...res, items, total: items.length };
  });
}

// ─── Console d'administration de la plateforme (JWT admin) ───────────────────
// Toutes ces routes exigent que le développeur connecté soit administrateur (403 sinon).

export type AdminMe = { email: string; admin: boolean };

/** GET /v1/admin/me — 200 si l'utilisateur courant est admin, 403 sinon. */
export function adminMe(): Promise<AdminMe> {
  return apiFetch<AdminMe>("/v1/admin/me");
}

export type AdminPlanCount = { plan: string; nombre: number };

export type AdminOverview = {
  nbDeveloppeurs: number;
  nbDeveloppeursBloques: number;
  nbClesActives: number;
  nbClesRevoquees: number;
  nbEntreprises: number;
  requetesBusinessCore: number;
  requetesKernelCore: number;
  nbErreursMois: number;
  repartitionPlans: AdminPlanCount[];
};

/** GET /v1/admin/overview — statistiques globales de la plateforme. */
export function adminOverview(): Promise<AdminOverview> {
  return apiFetch<AdminOverview>("/v1/admin/overview");
}

export type AdminDeveloperRow = {
  id: string;
  email: string;
  plan: string;
  status: string;
  createdAt: string;
  nbApplications: number;
  nbClesActives: number;
  consoMois: number;
  quota: number;
  illimite: boolean;
  pctConso: number;
  nbErreursMois: number;
  tempsReponseMoyenMs: number | null;
};

/** GET /v1/admin/developers — liste des développeurs avec plan, statut, conso. */
export function adminDevelopers(): Promise<AdminDeveloperRow[]> {
  return apiFetch<AdminDeveloperRow[]>("/v1/admin/developers");
}

/** Application d'un développeur — aligné sur ApplicationDuDeveloperRow (backend). */
export type AdminApplicationRow = {
  id: string;
  nom: string;
  numeroVersion: number;
  cycleVie: string;
  callbackUrl: string | null;
};

/** Clé API — aligné sur CleRow (backend : applicationId, pas entrepriseId). */
export type AdminCleRow = {
  id: string;
  nom: string;
  status: string;
  applicationId: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
};

export type AdminDeveloperDetail = {
  resume: AdminDeveloperRow;
  applications: AdminApplicationRow[];
  cles: AdminCleRow[];
};

/** GET /v1/admin/developers/{id} — détail d'un développeur (applications + clés). */
export function adminDeveloperDetail(id: string): Promise<AdminDeveloperDetail> {
  return apiFetch<AdminDeveloperDetail>(`/v1/admin/developers/${encodeURIComponent(id)}`);
}

export type AdminRequeteRow = {
  id: string;
  categorie: string;
  methode: string;
  endpoint: string;
  statutHttp: number;
  dureeMs: number;
  facturable: boolean;
  creeLe: string;
};

export type AdminRequetePage = {
  items: AdminRequeteRow[];
  total: number;
  page: number;
  taille: number;
};

export type AdminTrackFiltres = {
  categorie?: "KNL_CORE" | "BUSINESS_CORE" | null;
  methode?: string | null;
  periode?: PeriodeRequete | null;
  statut?: StatutRequete | null;
};

/** GET /v1/admin/developers/{id}/requests — track des requêtes FACTURABLES d'un développeur. */
export function adminTrack(
  id: string,
  filtres: AdminTrackFiltres = {},
  page: number = 0,
  taille: number = 25
): Promise<AdminRequetePage> {
  const params = new URLSearchParams();
  if (filtres.categorie) params.set("categorie", filtres.categorie);
  if (filtres.methode) params.set("methode", filtres.methode);
  if (filtres.periode) params.set("periode", filtres.periode);
  if (filtres.statut) params.set("statut", filtres.statut);
  params.set("page", String(page));
  params.set("taille", String(taille));
  return apiFetch<AdminRequetePage>(
    `/v1/admin/developers/${encodeURIComponent(id)}/requests?${params.toString()}`
  );
}

export type AdminPricingRow = {
  code: string;
  libelle: string | null;
  quotaMensuel: number;
  prixMensuel: number;
  devise: string;
  illimite: boolean;
  applicationsMax: number;
  applicationsIllimite: boolean;
};

/** GET /v1/admin/pricing — tarification courante de tous les plans. */
export function adminPricing(): Promise<AdminPricingRow[]> {
  return apiFetch<AdminPricingRow[]>("/v1/admin/pricing");
}

/**
 * POST /v1/admin/pricing/{code} — crée (si le code n'existe pas) ou modifie un forfait :
 * libellé / prix / quota / devise / limite d'applications. Persisté, effet immédiat.
 * applicationsMax < 0 (ou omis) = illimité.
 */
export function adminDefinirTarif(
  code: string,
  quotaMensuel: number,
  prixMensuel: number,
  devise: string,
  applicationsMax = -1,
  libelle: string | null = null
): Promise<void> {
  return apiFetch<void>(`/v1/admin/pricing/${encodeURIComponent(code)}`, {
    method: "POST",
    body: JSON.stringify({ quotaMensuel, prixMensuel, devise, applicationsMax, libelle }),
  });
}

/** DELETE /v1/admin/pricing/{code} — supprime un forfait (refusé pour FREE ou s'il a des abonnés). */
export function adminDeletePlan(code: string): Promise<void> {
  return apiFetch<void>(`/v1/admin/pricing/${encodeURIComponent(code)}`, { method: "DELETE" });
}

export type AdminPlanLigne = {
  code: string;
  prixMensuel: number;
  devise: string;
  quotaMensuel: number;
  illimite: boolean;
  nbAbonnes: number;
  caTheoriqueMensuel: number;
};

export type AdminBillingSummary = {
  plans: AdminPlanLigne[];
  caTheoriqueMensuelTotal: number;
  encaisseReel: number;
  devise: string;
};

/** GET /v1/admin/billing — facturation : plans, CA théorique, encaissé réel. */
export function adminBilling(): Promise<AdminBillingSummary> {
  return apiFetch<AdminBillingSummary>("/v1/admin/billing");
}

export type AdminPeriode = "JOUR" | "SEMAINE" | "MOIS" | "ANNEE";

export type AdminTimeseriesPoint = { label: string; total: number; facturables: number; erreurs: number };

/** GET /v1/admin/stats/requests-timeseries — évolution des requêtes (réelle) selon la période. */
export function adminRequestsTimeseries(periode: AdminPeriode): Promise<AdminTimeseriesPoint[]> {
  return apiFetch<AdminTimeseriesPoint[]>(`/v1/admin/stats/requests-timeseries?periode=${periode}`);
}

export type AdminTopApp = { id: string; nom: string; developerEmail: string; requetes: number };

/** GET /v1/admin/stats/top-applications — applications les plus sollicitées (réel) sur la période. */
export function adminTopApplications(periode: AdminPeriode, limite = 5): Promise<AdminTopApp[]> {
  return apiFetch<AdminTopApp[]>(`/v1/admin/stats/top-applications?periode=${periode}&limite=${limite}`);
}

export type AdminActivityItem = { type: string; label: string; detail: string; at: string | null };

/** GET /v1/admin/stats/activity — flux des derniers événements réels de la plateforme. */
export function adminActivity(limite = 12): Promise<AdminActivityItem[]> {
  return apiFetch<AdminActivityItem[]>(`/v1/admin/stats/activity?limite=${limite}`);
}

export type AdminApplicationGlobal = {
  id: string;
  nom: string;
  numeroVersion: number;
  cycleVie: string;
  callbackUrl: string | null;
  developerId: string;
  developerEmail: string;
};

/** GET /v1/admin/applications — toutes les applications de la plateforme (avec leur développeur). */
export function adminApplications(): Promise<AdminApplicationGlobal[]> {
  return apiFetch<AdminApplicationGlobal[]>("/v1/admin/applications");
}

export type AdminTraficRow = {
  id: string;
  developerEmail: string;
  applicationNom: string | null;
  categorie: string;
  methode: string;
  endpoint: string;
  statutHttp: number;
  dureeMs: number;
  facturable: boolean;
  creeLe: string;
};

export type AdminTraficPage = { items: AdminTraficRow[]; total: number; page: number; taille: number };

export type AdminTraficFiltres = {
  developer?: string;
  application?: string;
  facturable?: boolean;
  statut?: "OK" | "ERREUR";
  periode?: "1h" | "24h" | "7j" | "30j";
  recherche?: string;
  page?: number;
  taille?: number;
};

/** GET /v1/admin/traffic — flux global réel de toutes les requêtes de la plateforme, filtrable. */
export function adminTrafic(f: AdminTraficFiltres = {}): Promise<AdminTraficPage> {
  const p = new URLSearchParams();
  if (f.developer) p.set("developer", f.developer);
  if (f.application) p.set("application", f.application);
  if (f.facturable != null) p.set("facturable", String(f.facturable));
  if (f.statut) p.set("statut", f.statut);
  if (f.periode) p.set("periode", f.periode);
  if (f.recherche && f.recherche.trim()) p.set("recherche", f.recherche.trim());
  p.set("page", String(f.page ?? 0));
  p.set("taille", String(f.taille ?? 30));
  return apiFetch<AdminTraficPage>(`/v1/admin/traffic?${p.toString()}`);
}

export type AdminTransactionRow = {
  id: string;
  developerEmail: string;
  planFrom: string;
  planTo: string;
  montant: number;
  devise: string;
  statut: string;
  createdAt: string | null;
  paymentReference: string | null;
};

/** GET /v1/admin/transactions — achats de forfait réels (filtre statut : EN_ATTENTE/CONFIRME/REFUSE). */
export function adminTransactions(statut?: string): Promise<AdminTransactionRow[]> {
  return apiFetch<AdminTransactionRow[]>(`/v1/admin/transactions${statut ? `?statut=${statut}` : ""}`);
}

/** GET /v1/admin/stats/revenue-timeseries — revenus encaissés (confirmés) selon la période. */
export function adminRevenueTimeseries(periode: AdminPeriode): Promise<AdminTimeseriesPoint[]> {
  return apiFetch<AdminTimeseriesPoint[]>(`/v1/admin/stats/revenue-timeseries?periode=${periode}`);
}

/** POST /v1/admin/developers/{id}/block — suspend un développeur (ses clés cessent de marcher). */
export function adminBlockDeveloper(id: string): Promise<void> {
  return apiFetch<void>(`/v1/admin/developers/${encodeURIComponent(id)}/block`, { method: "POST" });
}

/** POST /v1/admin/developers/{id}/unblock — réactive un développeur suspendu. */
export function adminUnblockDeveloper(id: string): Promise<void> {
  return apiFetch<void>(`/v1/admin/developers/${encodeURIComponent(id)}/unblock`, { method: "POST" });
}

/** POST /v1/admin/keys/{id}/revoke — révoque une clé API (définitif). */
export function adminRevokeKey(id: string): Promise<void> {
  return apiFetch<void>(`/v1/admin/keys/${encodeURIComponent(id)}/revoke`, { method: "POST" });
}

/** POST /v1/admin/developers/{id}/plan — force le forfait d'un développeur (effet immédiat). */
export function adminChangeDeveloperPlan(id: string, plan: string): Promise<void> {
  return apiFetch<void>(`/v1/admin/developers/${encodeURIComponent(id)}/plan`, {
    method: "POST",
    body: JSON.stringify({ plan }),
  });
}

/** DELETE /v1/admin/developers/{id} — supprime un développeur (refusé s'il reste des clés actives). */
export function adminDeleteDeveloper(id: string): Promise<void> {
  return apiFetch<void>(`/v1/admin/developers/${encodeURIComponent(id)}`, { method: "DELETE" });
}
