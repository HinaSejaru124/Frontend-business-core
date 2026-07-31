/**
 * Catalogue RÉEL des endpoints du backend Business Core, avec le mode d'authentification
 * effectivement exigé par `SecurityConfig` (voir ROUTES_INTEGRATION_TERMINAL) et
 * `AuthRouteClassifier`. Ne rien inventer ici : chaque ligne est vérifiée contre un
 * `@RequestMapping` / `@GetMapping`… d'un contrôleur.
 *
 * ⚠️ Piège corrigé le 31/07/2026 : seules 5 familles de routes acceptent l'alias `/v1/applications`
 * (application elle-même, api-keys, contract, profile, config — contrôleurs à double `@RequestMapping`).
 * Tout le reste — acteurs, règles locales, opérations, traces, transactions — n'existe QUE sous
 * `/v1/businesses/...`. L'ancienne version de ce fichier annonçait `/v1/applications/{id}/operations`
 * & co, qui renvoient 404.
 */

export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

/**
 * Mode d'authentification exigé :
 * - `public`      : aucun en-tête ;
 * - `jwt`         : `Authorization: Bearer <JWT développeur>` (console) ;
 * - `cle`         : `X-BC-Client-Id` + `X-BC-Api-Key` UNIQUEMENT (le JWT est explicitement refusé) ;
 * - `jwt-ou-cle`  : les deux voies fonctionnent (surface runtime d'une application) ;
 * - `jwt-acteur`  : Bearer, mais le JWT d'un acteur métier (émis par `actors:login`).
 */
export type AuthMode = "public" | "jwt" | "cle" | "jwt-ou-cle" | "jwt-acteur";

export type Endpoint = {
  method: HttpMethod;
  path: string;
  usage: string;
  auth: AuthMode;
};

export type EndpointGroup = {
  group: string;
  /** Ce que ce groupe permet de faire, en une phrase. */
  intro: string;
  items: Endpoint[];
};

/** Libellé court affiché dans la référence API. */
export const AUTH_LABEL: Record<AuthMode, string> = {
  public: "Public",
  jwt: "JWT",
  cle: "Clé API",
  "jwt-ou-cle": "JWT ou clé API",
  "jwt-acteur": "JWT acteur",
};

// ─── Design-time : ce que le développeur fait depuis la console (JWT) ────────────────

export const ENDPOINTS_CONSOLE: EndpointGroup[] = [
  {
    group: "Compte & session",
    intro: "Créer son compte, se connecter, consulter son profil et son plan.",
    items: [
      { method: "POST", path: "/v1/registration", usage: "Créer un compte développeur (firstName, lastName, email, password, entreprise, planCode?)", auth: "public" },
      { method: "POST", path: "/v1/auth/login", usage: "Se connecter → { accessToken, authorities, organisations, owner }", auth: "public" },
      { method: "GET", path: "/v1/auth/me", usage: "Profil courant → { tenantId, actorId, permissions, owner, developerId, email, plan, entrepriseNom }", auth: "jwt" },
      { method: "GET", path: "/v1/dashboard", usage: "Tableau de bord : usage, opérations les plus appelées, activité récente", auth: "jwt" },
      { method: "GET", path: "/v1/dashboard/sparkline", usage: "Série temporelle courte pour le graphique d'usage", auth: "jwt" },
      { method: "GET", path: "/v1/requetes", usage: "Journal des requêtes reçues (onglet Audit)", auth: "jwt" },
    ],
  },
  {
    group: "Entreprise du développeur",
    intro: "Votre entreprise = une organisation unique, dans laquelle vivent toutes vos applications.",
    items: [
      { method: "GET", path: "/v1/enterprise/status", usage: "État : DEFINIE, CHOIX_REQUIS (options existantes) ou NOM_REQUIS", auth: "jwt" },
      { method: "POST", path: "/v1/enterprise/select", usage: "Rattacher une organisation déjà possédée ({ organizationId, nom })", auth: "jwt" },
      { method: "POST", path: "/v1/enterprise/provision", usage: "Créer une organisation neuve pour ce nom ({ nom })", auth: "jwt" },
    ],
  },
  {
    group: "Plans & facturation",
    intro: "Consulter les plans et changer de plan (paiement mobile money réel).",
    items: [
      { method: "GET", path: "/v1/plans", usage: "Catalogue des plans et de leurs quotas", auth: "public" },
      { method: "POST", path: "/v1/plan/upgrade", usage: "Demander un changement de plan → EN_ATTENTE + urlPaiement", auth: "jwt" },
      { method: "POST", path: "/v1/plan/finalize", usage: "Vérifier le paiement en attente et activer le plan si confirmé", auth: "jwt" },
    ],
  },
  {
    group: "Types métier",
    intro: "Le modèle de votre métier. Un type se versionne ; une version publiée devient immuable.",
    items: [
      { method: "POST", path: "/v1/business-types", usage: "Créer un type ({ code, nom, domainCode?, domainNom? })", auth: "jwt" },
      { method: "GET", path: "/v1/business-types", usage: "Lister vos types métier", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}", usage: "Consulter un type", auth: "jwt" },
      { method: "POST", path: "/v1/business-types/{typeId}/publish", usage: "Publier le type (BROUILLON → PUBLIE)", auth: "jwt" },
      { method: "POST", path: "/v1/business-types/{typeId}/archive", usage: "Archiver le type", auth: "jwt" },
      { method: "POST", path: "/v1/business-types/{typeId}/versions", usage: "Créer une nouvelle version", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}/versions", usage: "Lister les versions", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}/versions/{n}", usage: "Consulter une version", auth: "jwt" },
      { method: "POST", path: "/v1/business-types/{typeId}/versions/{n}/publish", usage: "Publier la version (la fige : elle devient immuable)", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}/versions/{n}/config", usage: "Lire les paramètres de configuration de la version", auth: "jwt" },
      { method: "POST", path: "/v1/business-types/{typeId}/versions/{n}/config", usage: "Définir un paramètre de configuration", auth: "jwt" },
    ],
  },
  {
    group: "Contenu d'une version",
    intro: "Offres, rôles, règles et opérations se déclarent DANS une version, avant publication.",
    items: [
      { method: "POST", path: "/v1/business-types/{typeId}/versions/{n}/offers", usage: "Déclarer une offre ({ nom, formePrix, prix?, capacites? })", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}/versions/{n}/offers", usage: "Lister les offres", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}/versions/{n}/offers/{offerId}", usage: "Consulter une offre", auth: "jwt" },
      { method: "PUT", path: "/v1/business-types/{typeId}/versions/{n}/offers/{offerId}", usage: "Modifier une offre", auth: "jwt" },
      { method: "DELETE", path: "/v1/business-types/{typeId}/versions/{n}/offers/{offerId}", usage: "Supprimer une offre", auth: "jwt" },
      { method: "POST", path: "/v1/business-types/{typeId}/versions/{n}/roles", usage: "Déclarer un rôle ({ code, categorie: OPERATEUR | BENEFICIAIRE })", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}/versions/{n}/roles", usage: "Lister les rôles", auth: "jwt" },
      { method: "PUT", path: "/v1/business-types/{typeId}/versions/{n}/roles/{roleId}", usage: "Modifier un rôle", auth: "jwt" },
      { method: "DELETE", path: "/v1/business-types/{typeId}/versions/{n}/roles/{roleId}", usage: "Supprimer un rôle", auth: "jwt" },
      { method: "POST", path: "/v1/business-types/{typeId}/versions/{n}/rules", usage: "Déclarer une règle ({ declencheur, condition, effet, rolesAutorisesADeroger? })", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}/versions/{n}/rules", usage: "Lister les règles de la version", auth: "jwt" },
      { method: "GET", path: "/v1/business-types/{typeId}/versions/{n}/rules/{ruleId}", usage: "Consulter une règle", auth: "jwt" },
      { method: "PUT", path: "/v1/business-types/{typeId}/versions/{n}/rules/{ruleId}", usage: "Modifier une règle", auth: "jwt" },
      { method: "DELETE", path: "/v1/business-types/{typeId}/versions/{n}/rules/{ruleId}", usage: "Supprimer une règle", auth: "jwt" },
      { method: "POST", path: "/v1/business-types/{typeId}/versions/{n}/operations", usage: "Déclarer une opération et ses étapes de saga", auth: "jwt" },
    ],
  },
  {
    group: "Applications",
    intro: "Une application épingle une version publiée d'un type. Alias accepté : /v1/businesses.",
    items: [
      { method: "POST", path: "/v1/applications", usage: "Créer une application ({ typeId, versionNumber, nom })", auth: "jwt" },
      { method: "GET", path: "/v1/applications", usage: "Lister vos applications", auth: "jwt" },
      { method: "GET", path: "/v1/applications/{id}", usage: "Consulter une application", auth: "jwt" },
      { method: "PUT", path: "/v1/applications/{id}", usage: "Renommer une application", auth: "jwt" },
      { method: "DELETE", path: "/v1/applications/{id}", usage: "Archiver une application", auth: "jwt" },
      { method: "POST", path: "/v1/applications/{id}/approve", usage: "Approuver l'organisation rattachée", auth: "jwt" },
      { method: "PUT", path: "/v1/applications/{id}/lifecycle", usage: "Changer le cycle de vie (ACTIVE | SUSPENDUE | FERMEE)", auth: "jwt" },
      { method: "GET", path: "/v1/applications/{id}/contract", usage: "Lire le contrat technique (URLs de callback/retour)", auth: "jwt" },
      { method: "PUT", path: "/v1/applications/{id}/contract", usage: "Définir callbackUrl, successUrl, errorUrl, cancelUrl", auth: "jwt" },
      { method: "GET", path: "/v1/applications/{id}/profile", usage: "Lire le profil (description, logo, couleur…)", auth: "jwt" },
      { method: "PUT", path: "/v1/applications/{id}/profile", usage: "Mettre à jour le profil", auth: "jwt" },
      { method: "GET", path: "/v1/applications/{id}/config", usage: "Lire la configuration effective de l'application", auth: "jwt" },
      { method: "PUT", path: "/v1/applications/{id}/config/{cle}", usage: "Surcharger un paramètre pour cette application", auth: "jwt" },
    ],
  },
  {
    group: "Clés API",
    intro: "Au plus une clé active par application. Le secret reste consultable (stocké chiffré, pas haché).",
    items: [
      { method: "POST", path: "/v1/applications/{id}/api-keys", usage: "Créer la clé → { id, apiKey, name, entrepriseId }. 409 si une clé est déjà active", auth: "jwt" },
      { method: "GET", path: "/v1/applications/{id}/api-keys", usage: "Consulter la clé active — métadonnées ET secret (apiKey null pour les clés créées avant le stockage chiffré)", auth: "jwt" },
      { method: "PATCH", path: "/v1/applications/{id}/api-keys", usage: "Renommer la clé active", auth: "jwt" },
      { method: "POST", path: "/v1/applications/{id}/api-keys:revoke", usage: "Révoquer la clé (effet immédiat)", auth: "jwt" },
    ],
  },
  {
    group: "Acteurs & règles locales d'une application",
    intro: "⚠️ Ces routes n'existent que sous /v1/businesses — l'alias /v1/applications ne s'applique pas ici.",
    items: [
      { method: "POST", path: "/v1/businesses/{id}/actors", usage: "Rattacher une identité kernel déjà connue à un rôle", auth: "jwt" },
      { method: "GET", path: "/v1/businesses/{id}/actors", usage: "Lister les acteurs de l'application", auth: "jwt" },
      { method: "GET", path: "/v1/businesses/{id}/actors/{actorId}", usage: "Consulter un acteur", auth: "jwt" },
      { method: "PUT", path: "/v1/businesses/{id}/actors/{actorId}", usage: "Modifier un acteur (rôle, état)", auth: "jwt" },
      { method: "DELETE", path: "/v1/businesses/{id}/actors/{actorId}", usage: "Détacher un acteur", auth: "jwt" },
      { method: "POST", path: "/v1/businesses/{id}/rules", usage: "Ajouter une règle propre à cette application", auth: "jwt" },
      { method: "GET", path: "/v1/businesses/{id}/rules", usage: "Lister les règles locales", auth: "jwt" },
      { method: "GET", path: "/v1/businesses/{id}/rules/{ruleId}", usage: "Consulter une règle locale", auth: "jwt" },
      { method: "PUT", path: "/v1/businesses/{id}/rules/{ruleId}", usage: "Modifier une règle locale", auth: "jwt" },
      { method: "DELETE", path: "/v1/businesses/{id}/rules/{ruleId}", usage: "Supprimer une règle locale", auth: "jwt" },
    ],
  },
];

// ─── Runtime : ce que le backend de VOTRE application appelle avec sa clé API ────────

export const ENDPOINTS_RUNTIME: EndpointGroup[] = [
  {
    group: "Identité de l'application",
    intro: "Le backend terminal se reconnaît lui-même à partir de sa clé.",
    items: [
      { method: "GET", path: "/v1/businesses/me", usage: "L'application à laquelle la clé est scopée", auth: "jwt-ou-cle" },
    ],
  },
  {
    group: "Authentification des acteurs métier",
    intro: "Vos utilisateurs finaux (caissier, pharmacien…). Ces deux routes refusent le JWT développeur : la clé API est obligatoire.",
    items: [
      { method: "POST", path: "/v1/businesses/{id}/actors:register", usage: "Inscrire un acteur ({ roleMetierId, email, password, firstName, lastName }) — rôle OPERATEUR requis", auth: "cle" },
      { method: "POST", path: "/v1/businesses/{id}/actors:login", usage: "Connecter un acteur ({ principal, password }) → JWT acteur + contexte métier", auth: "cle" },
      { method: "GET", path: "/v1/businesses/{id}/actors/me", usage: "Contexte de l'acteur porteur du JWT acteur", auth: "jwt-acteur" },
    ],
  },
  {
    group: "Opérations",
    intro: "Le cœur du runtime : déclencher un acte métier déclaré dans la version épinglée.",
    items: [
      { method: "GET", path: "/v1/businesses/{id}/operations", usage: "Lister les opérations disponibles", auth: "jwt-ou-cle" },
      { method: "GET", path: "/v1/businesses/{id}/operations/{name}", usage: "Consulter une opération par son nom", auth: "jwt-ou-cle" },
      { method: "POST", path: "/v1/businesses/{id}/operations/{name}:execute", usage: "Exécuter → 200 COMPLETEE, 202 EN_COURS (différée), 422 si règle bloquante. En-tête Idempotency-Key accepté", auth: "jwt-ou-cle" },
    ],
  },
  {
    group: "Suivi & historique",
    intro: "Traces d'exécution (audit) et transactions produites par les opérations.",
    items: [
      { method: "GET", path: "/v1/businesses/{id}/traces", usage: "Lister les traces d'exécution", auth: "jwt-ou-cle" },
      { method: "GET", path: "/v1/businesses/{id}/traces/{traceId}", usage: "Suivre une opération différée (EN_COURS | COMPLETEE | COMPENSEE)", auth: "jwt-ou-cle" },
      { method: "GET", path: "/v1/businesses/{id}/transactions", usage: "Historique des transactions", auth: "jwt-ou-cle" },
      { method: "GET", path: "/v1/businesses/{id}/transactions/{billId}", usage: "Détail d'une transaction", auth: "jwt-ou-cle" },
      { method: "GET", path: "/v1/businesses/{id}/orders/{orderId}", usage: "Détail d'une commande", auth: "jwt-ou-cle" },
    ],
  },
  {
    group: "Synchronisation & télémétrie",
    intro: "Mode hors-ligne (journal de changements) et remontée de métriques.",
    items: [
      { method: "GET", path: "/v1/sync?since={curseur}&limit={n}", usage: "Changements depuis un curseur ; since=0 rejoue tout. Repassez versionCourante au tour suivant", auth: "jwt-ou-cle" },
      { method: "POST", path: "/v1/telemetry/requests", usage: "Remonter les requêtes de votre application (jamais facturé, jamais bloqué par le quota)", auth: "jwt-ou-cle" },
    ],
  },
];

/** Compat : ancienne export unique, conservée pour tout consommateur résiduel. */
export const ENDPOINTS: EndpointGroup[] = [...ENDPOINTS_CONSOLE, ...ENDPOINTS_RUNTIME];
