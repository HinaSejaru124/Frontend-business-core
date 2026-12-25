"use client";

import { API_BASE } from "@/lib/api";
import type { ReactNode } from "react";
import CodeWindow from "@/components/CodeWindow";
import HttpBadge from "@/components/HttpBadge";
import DocsNav, { type DocsNavItem } from "@/components/DocsNav";
import DocsSearch, { type EntreeRecherche } from "@/components/DocsSearch";
import { AUTH_LABEL, ENDPOINTS_CONSOLE, ENDPOINTS_RUNTIME, type AuthMode, type EndpointGroup } from "@/lib/endpoints";
import { cn } from "@/lib/cn";

/**
 * Documentation développeur — refonte complète (31/07/2026).
 *
 * Règle absolue de ce fichier : **rien d'inventé**. Chaque chemin, en-tête, code d'erreur, valeur
 * d'énumération et champ de payload cité ici a été vérifié dans le backend (contrôleurs REST,
 * SecurityConfig, ProblemException, énumérations du domaine). Si une information n'est pas
 * vérifiable dans le code, elle ne figure pas ici.
 */

/** Sommaire — doit rester aligné avec les `id` des <section> plus bas. */
const SOMMAIRE: DocsNavItem[] = [
  { id: "introduction", label: "Introduction" },
  { id: "concepts", label: "Concepts clés" },
  { id: "demarrage", label: "Démarrage rapide" },
  {
    id: "guide",
    label: "Guide pas à pas",
    enfants: [
      { id: "etape-type", label: "1. Type métier" },
      { id: "etape-version", label: "2. Contenu de version" },
      { id: "etape-publier", label: "3. Publier" },
      { id: "etape-application", label: "4. Application" },
      { id: "etape-cle", label: "5. Clé API" },
    ],
  },
  { id: "authentification", label: "Authentification" },
  { id: "runtime", label: "Intégrer votre backend" },
  { id: "reference", label: "Référence API" },
  { id: "erreurs", label: "Erreurs & dépannage" },
  { id: "quotas", label: "Quotas & plans" },
];

/**
 * Index de recherche. Les `motsCles` contiennent délibérément ce qu'un développeur tape réellement
 * (un code d'erreur, un en-tête, un verbe) et pas seulement les mots du titre. Les endpoints sont
 * ajoutés automatiquement plus bas : chercher « :execute » ou « /v1/sync » doit fonctionner.
 */
const INDEX_STATIQUE: EntreeRecherche[] = [
  { id: "introduction", titre: "Introduction — conception vs exécution", categorie: "Général", motsCles: "commencer demarrer presentation design-time runtime deux temps" },
  { id: "concepts", titre: "Concepts clés : les 7 notions", categorie: "Concepts", motsCles: "type metier version offre role regle operation application vocabulaire" },
  { id: "concepts", titre: "Valeurs autorisées (énumérations)", categorie: "Concepts", motsCles: "enum BLOQUER EXIGER VALIDER AJUSTER ALERTER DEROGER OPERATEUR BENEFICIAIRE FIXE GRATUIT SUR_DEVIS STOCKABLE PLANIFIABLE RESERVABLE RECURRENT BROUILLON PUBLIE ARCHIVE ACTIVE SUSPENDUE FERMEE declencheur typeEtape" },
  { id: "demarrage", titre: "Démarrage rapide (7 étapes)", categorie: "Guide", motsCles: "quickstart premier appel parcours complet debuter" },
  { id: "demarrage", titre: "Se connecter en ligne de commande", categorie: "Guide", motsCles: "login curl jwt token accessToken bearer session" },
  { id: "etape-type", titre: "1. Créer un type métier", categorie: "Guide", motsCles: "business-types code nom domainCode brouillon creer modele" },
  { id: "etape-version", titre: "2. Déclarer offres, rôles, règles, opérations", categorie: "Guide", motsCles: "offers roles rules operations saga etapes version contenu declarer" },
  { id: "etape-publier", titre: "3. Publier le type puis la version", categorie: "Guide", motsCles: "publish publier immuable fige version type" },
  { id: "etape-application", titre: "4. Créer l'application", categorie: "Guide", motsCles: "applications creer nom typeId versionNumber contrat callbackUrl cycle de vie" },
  { id: "etape-cle", titre: "5. Obtenir et gérer la clé API", categorie: "Guide", motsCles: "api-keys cle secret creer generer revoquer renommer rotation copier reveler" },
  { id: "cle-workflow", titre: "Workflow complet pour générer une clé API", categorie: "Clés API", motsCles: "etapes obtenir cle api generer parcours console ecran onglet" },
  { id: "cle-retrouver", titre: "Retrouver le secret d'une clé existante", categorie: "Clés API", motsCles: "revoir reafficher consulter perdu oeil masquer copier secret visible permanence" },
  { id: "authentification", titre: "Authentification : JWT, clé API, JWT acteur", categorie: "Authentification", motsCles: "X-BC-Client-Id X-BC-Api-Key bearer authorization developerId entetes headers 401 403" },
  { id: "authentification", titre: "Préfixes /v1/applications ou /v1/businesses", categorie: "Authentification", motsCles: "404 alias url chemin prefixe businesses applications" },
  { id: "runtime", titre: "Exécuter une opération", categorie: "Intégration", motsCles: "execute 200 202 422 idempotency-key idempotence differe trace parametres" },
  { id: "runtime", titre: "Authentifier vos utilisateurs finaux (acteurs)", categorie: "Intégration", motsCles: "actors register login acteur operateur beneficiaire utilisateur final caissier" },
  { id: "runtime", titre: "Fonctionner hors ligne (synchronisation)", categorie: "Intégration", motsCles: "sync since curseur offline journal changements versionCourante" },
  { id: "runtime", titre: "Bonnes pratiques d'intégration", categorie: "Intégration", motsCles: "securite secret backend navigateur traceId telemetrie conseils" },
  { id: "reference", titre: "Référence API complète", categorie: "Référence", motsCles: "endpoints routes liste toutes api" },
  { id: "erreurs", titre: "Format d'erreur RFC 7807", categorie: "Erreurs", motsCles: "problem+json title status detail violatedRule requiredAction requiredDocument" },
  { id: "erreurs", titre: "Que faire selon le code HTTP", categorie: "Erreurs", motsCles: "400 401 402 403 404 409 422 502 503 depannage corriger resoudre" },
  { id: "erreurs", titre: "Codes violatedRule", categorie: "Erreurs", motsCles: "ROLE_DECLENCHEUR_REQUIS IDEMPOTENCE_EN_COURS IDEMPOTENCE_COMPENSEE PLAN_INCONNU PAIEMENT_REFUSE" },
  { id: "erreurs", titre: "Symptômes fréquents (FAQ)", categorie: "Erreurs", motsCles: "probleme faq marche pas bloque 401 404 409 202 402 aide" },
  { id: "quotas", titre: "Quotas & plans", categorie: "Facturation", motsCles: "402 quota mensuel plan limite facturation consommation telemetrie" },
];

/** Index complet = sections + toutes les routes (pour chercher un chemin directement). */
const INDEX_RECHERCHE: EntreeRecherche[] = [
  ...INDEX_STATIQUE,
  ...[...ENDPOINTS_CONSOLE, ...ENDPOINTS_RUNTIME].flatMap((g) =>
    g.items.map((ep) => ({
      id: "reference",
      titre: `${ep.method} ${ep.path}`,
      categorie: g.group,
      motsCles: `${ep.usage} ${AUTH_LABEL[ep.auth]}`,
    }))
  ),
];

// ─── Petits composants de mise en page ──────────────────────────────────────────────

function Section({ id, titre, chapo, children }: { id: string; titre: string; chapo?: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-16 scroll-mt-24 first:mt-0">
      <h2 className="text-2xl font-bold text-ink">{titre}</h2>
      {chapo && <p className="mt-3 text-[15px] leading-relaxed text-muted">{chapo}</p>}
      {children}
    </section>
  );
}

function SousSection({ id, titre, children }: { id?: string; titre: string; children: ReactNode }) {
  return (
    <div id={id} className={cn("mt-10", id && "scroll-mt-24")}>
      <h3 className="text-lg font-semibold text-ink">{titre}</h3>
      {children}
    </div>
  );
}

function Note({ ton = "info", titre, children }: { ton?: "info" | "attention" | "danger"; titre?: string; children: ReactNode }) {
  const styles = {
    info: "border-brand bg-tint",
    attention: "border-warn bg-warn/5",
    danger: "border-danger bg-danger/5",
  }[ton];
  const puce = { info: "Bon à savoir", attention: "Attention", danger: "Piège classique" }[ton];
  return (
    <div className={cn("mt-5 border-l-2 px-4 py-3", styles)}>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink">{titre ?? puce}</div>
      <div className="mt-1.5 text-[13.5px] leading-relaxed text-body">{children}</div>
    </div>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <code className="bg-subtle px-1 font-mono text-[12.5px] text-ink">{children}</code>;
}

/** Étape numérotée du guide. */
function Etape({ n, titre, children }: { n: number; titre: string; children: ReactNode }) {
  return (
    <div className="mt-6 flex gap-4">
      <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-night font-mono text-[12px] font-semibold text-white">
        {n}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold text-ink">{titre}</div>
        <div className="mt-1.5 text-sm leading-relaxed text-body">{children}</div>
      </div>
    </div>
  );
}

function Tableau({ entetes, lignes }: { entetes: string[]; lignes: ReactNode[][] }) {
  return (
    <div className="mt-5 overflow-x-auto border border-line">
      <table className="w-full min-w-[560px] border-collapse text-left text-[13.5px]">
        <thead>
          <tr className="bg-subtle">
            {entetes.map((h) => (
              <th key={h} className="border-b border-line px-4 py-2.5 font-semibold text-ink">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((ligne, i) => (
            <tr key={i} className={cn(i !== 0 && "border-t border-line")}>
              {ligne.map((cellule, j) => (
                <td key={j} className="px-4 py-2.5 align-top text-body">
                  {cellule}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const AUTH_STYLES: Record<AuthMode, string> = {
  public: "border-line bg-surface text-muted",
  jwt: "border-brand/30 bg-brand/5 text-brand",
  cle: "border-ink/25 bg-ink/5 text-ink",
  "jwt-ou-cle": "border-line bg-subtle text-body",
  "jwt-acteur": "border-line bg-subtle text-body",
};

function AuthBadge({ mode }: { mode: AuthMode }) {
  return (
    <span className={cn("inline-block whitespace-nowrap border px-1.5 py-0.5 font-mono text-[10.5px]", AUTH_STYLES[mode])}>
      {AUTH_LABEL[mode]}
    </span>
  );
}

function GroupeEndpoints({ groupe }: { groupe: EndpointGroup }) {
  return (
    <div className="mt-8">
      <h4 className="text-[15px] font-semibold text-ink">{groupe.group}</h4>
      <p className="mt-1 text-[13px] text-muted">{groupe.intro}</p>
      <div className="mt-3 rounded-xl border border-line bg-surface">
        {groupe.items.map((ep, i) => (
          <div
            key={ep.method + ep.path}
            className={cn("flex flex-col gap-2 px-4 py-3", i !== 0 && "border-t border-line")}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <HttpBadge method={ep.method} />
              <code className="break-all font-mono text-[12.5px] text-ink">{ep.path}</code>
              <span className="ml-auto">
                <AuthBadge mode={ep.auth} />
              </span>
            </div>
            <span className="text-[13px] leading-relaxed text-muted">{ep.usage}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Extraits de code (tous exécutables tels quels) ─────────────────────────────────

const CODE_LOGIN = `# 1. Se connecter (public) — récupère le JWT développeur
curl -X POST "$API/v1/auth/login" \\
  -H "Content-Type: application/json" \\
  -d '{ "principal": "vous@exemple.com", "password": "••••••••" }'

# → { "accessToken": "eyJ...", "authorities": [...], "organisations": [...], "owner": true }

# 2. Réutiliser ce jeton sur toutes les routes de la console
curl "$API/v1/auth/me" -H "Authorization: Bearer $JWT"`;

const CODE_TYPE = `# Créer le type métier (il naît en BROUILLON)
curl -X POST "$API/v1/business-types" \\
  -H "Authorization: Bearer $JWT" \\
  -H "Content-Type: application/json" \\
  -d '{
    "code": "PHARMACIE",
    "nom": "Pharmacie d avant-garde",
    "domainCode": "SANTE",
    "domainNom": "Santé"
  }'

# → 201 { "id": "8f3a...", "code": "PHARMACIE", "statut": "BROUILLON" }

# Créer sa première version
curl -X POST "$API/v1/business-types/$TYPE_ID/versions" \\
  -H "Authorization: Bearer $JWT"`;

const CODE_VERSION = `# Un rôle : qui agit dans votre métier
curl -X POST "$API/v1/business-types/$TYPE_ID/versions/1/roles" \\
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \\
  -d '{ "code": "CAISSIER", "categorie": "OPERATEUR" }'

# Une offre : ce que vous vendez
curl -X POST "$API/v1/business-types/$TYPE_ID/versions/1/offers" \\
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \\
  -d '{ "nom": "Paracétamol 500mg", "formePrix": "FIXE", "prix": 1500.00,
        "capacites": ["STOCKABLE"] }'

# Une règle : ce que votre métier interdit ou impose
curl -X POST "$API/v1/business-types/$TYPE_ID/versions/1/rules" \\
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \\
  -d '{ "declencheur": "AVANT_VENTE", "condition": "montant > 50000",
        "effet": "BLOQUER", "rolesAutorisesADeroger": ["MANAGER"] }'

# Une opération : l acte métier, décomposé en étapes (saga)
curl -X POST "$API/v1/business-types/$TYPE_ID/versions/1/operations" \\
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \\
  -d '{
    "nom": "vente",
    "roleDeclencheur": "CAISSIER",
    "declencheurRegles": "AVANT_VENTE",
    "differe": false,
    "etapes": [
      { "ordre": 1, "typeEtape": "VERIFIER_STOCK" },
      { "ordre": 2, "typeEtape": "EVALUER_REGLES" },
      { "ordre": 3, "typeEtape": "ENGAGER_STOCK" },
      { "ordre": 4, "typeEtape": "ENREGISTRER_VENTE" },
      { "ordre": 5, "typeEtape": "ENCAISSER" }
    ]
  }'`;

const CODE_PUBLIER = `# Publier la VERSION — elle devient immuable
curl -X POST "$API/v1/business-types/$TYPE_ID/versions/1/publish" \\
  -H "Authorization: Bearer $JWT"

# Publier le TYPE — il devient utilisable pour créer des applications
curl -X POST "$API/v1/business-types/$TYPE_ID/publish" \\
  -H "Authorization: Bearer $JWT"`;

const CODE_APP = `# Créer l application sur une version PUBLIÉE
curl -X POST "$API/v1/applications" \\
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \\
  -d '{ "typeId": "'$TYPE_ID'", "versionNumber": 1, "nom": "Pharmacie Centrale" }'

# → 201 { "id": "c1d2...", "nom": "Pharmacie Centrale", "cycleVie": "ACTIVE" }

# Déclarer les URLs de retour de votre application (contrat technique)
curl -X PUT "$API/v1/applications/$APP_ID/contract" \\
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \\
  -d '{ "callbackUrl": "https://mon-app.exemple.com/webhooks/business-core",
        "successUrl":  "https://mon-app.exemple.com/paiement/succes",
        "errorUrl":    "https://mon-app.exemple.com/paiement/erreur",
        "cancelUrl":   "https://mon-app.exemple.com/paiement/annule" }'`;

const CODE_CLE = `# Émettre la clé de l application
curl -X POST "$API/v1/applications/$APP_ID/api-keys" \\
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \\
  -d '{ "name": "Production" }'

# → 201 {
#     "id": "5b7e...",
#     "apiKey": "bc_live_9f2c...",   ← le secret
#     "name": "Production",
#     "entrepriseId": "c1d2..."
#   }

# Le relire plus tard : le secret reste consultable (stocké chiffré, pas haché)
curl "$API/v1/applications/$APP_ID/api-keys" -H "Authorization: Bearer $JWT"

# → 200 {
#     "id": "5b7e...", "name": "Production", "status": "ACTIVE",
#     "createdAt": "...", "lastUsedAt": "...",
#     "apiKey": "bc_live_9f2c..."   ← toujours là (null pour les clés d avant le chiffrement)
#   }

# Le X-BC-Client-Id à utiliser avec ce secret = votre developerId
curl "$API/v1/auth/me" -H "Authorization: Bearer $JWT" | jq -r .developerId`;

const CODE_RUNTIME = `# Depuis le backend de VOTRE application — jamais depuis le navigateur
export BC_CLIENT_ID="<developerId>"     # GET /v1/auth/me
export BC_API_KEY="bc_live_9f2c..."     # le secret copié à la création

# Exécuter une opération métier
curl -X POST "$API/v1/businesses/$APP_ID/operations/vente:execute" \\
  -H "X-BC-Client-Id: $BC_CLIENT_ID" \\
  -H "X-BC-Api-Key: $BC_API_KEY" \\
  -H "X-BC-On-Behalf-Of: $CAISSIER_ID" \\
  -H "Idempotency-Key: cmd-2026-07-31-000123" \\
  -H "Content-Type: application/json" \\
  -d '{ "parametres": { "offreId": "...", "quantite": 2, "montant": 3000 } }'

# CAISSIER_ID : l'acteurKernelId renvoyé par actors:register ou actors:login.
# Il n'est exigé que si l'opération a un rôle déclencheur.

# → 200 { "statut": "COMPLETEE", "transactionId": "...", "traceId": "..." }
# → 202 { "statut": "EN_COURS", "traceId": "...", "suivi": "/v1/businesses/.../traces/..." }
# → 422 règle métier bloquante (voir « Erreurs & dépannage »)`;

const CODE_ACTEUR = `# Inscrire un utilisateur final de votre application (rôle OPERATEUR)
curl -X POST "$API/v1/businesses/$APP_ID/actors:register" \\
  -H "X-BC-Client-Id: $BC_CLIENT_ID" -H "X-BC-Api-Key: $BC_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "roleMetierId": "<uuid du rôle CAISSIER>", "email": "jean@pharma.cm",
        "password": "••••••••", "firstName": "Jean", "lastName": "Kamdem" }'

# Le connecter — renvoie un JWT propre à cet acteur
curl -X POST "$API/v1/businesses/$APP_ID/actors:login" \\
  -H "X-BC-Client-Id: $BC_CLIENT_ID" -H "X-BC-Api-Key: $BC_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "principal": "jean@pharma.cm", "password": "••••••••" }'

# Avec ce JWT acteur, votre frontend peut résoudre son contexte métier
curl "$API/v1/businesses/$APP_ID/actors/me" -H "Authorization: Bearer $JWT_ACTEUR"`;

const CODE_ERREUR = `HTTP/1.1 422 Unprocessable Entity
Content-Type: application/problem+json

{
  "type": "about:blank",
  "title": "Règle métier violée",
  "status": 422,
  "detail": "La vente dépasse le plafond autorisé pour ce rôle.",
  "violatedRule": "PLAFOND_VENTE",
  "requiredAction": "DEROGATION_MANAGER"
}`;

const CODE_SYNC = `# Premier appel : since=0 rejoue tout le journal (snapshot initial)
curl "$API/v1/sync?since=0&limit=100" \\
  -H "X-BC-Client-Id: $BC_CLIENT_ID" -H "X-BC-Api-Key: $BC_API_KEY"

# → { "evenements": [...], "versionCourante": 42 }
# Appel suivant : repassez versionCourante en since
curl "$API/v1/sync?since=42" \\
  -H "X-BC-Client-Id: $BC_CLIENT_ID" -H "X-BC-Api-Key: $BC_API_KEY"`;

// ─── Page ───────────────────────────────────────────────────────────────────────────

export default function ConsoleDocsPage() {
  return (
    <div className="animate-fade-up grid gap-12 py-4 lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block">
        <DocsNav items={SOMMAIRE} />
      </aside>

      <div className="min-w-0 max-w-3xl">
        {/* Recherche — la doc est longue, on doit pouvoir sauter directement à la bonne section. */}
        <div className="sticky top-16 z-30 -mx-2 mb-10 bg-subtle/95 px-2 py-3">
          <DocsSearch entrees={INDEX_RECHERCHE} />
        </div>

        {/* ── Introduction ── */}
        <section id="introduction" className="scroll-mt-24">
          <h1 className="mt-2 text-4xl font-bold text-ink">Construire avec Business Core</h1>
          <p className="mt-4 text-base leading-relaxed text-muted">
            Business Core vous permet de <strong className="text-ink">déclarer votre métier en données</strong> plutôt
            que de le coder : vous décrivez vos offres, vos rôles, vos règles et vos opérations, puis vous appelez une
            API qui les exécute. Votre application n&apos;a plus à réimplémenter la logique de stock, de règles
            métier, de facturation ou de traçabilité.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-surface p-5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-brand">Temps 1 — Conception</div>
              <div className="mt-2 text-[15px] font-semibold text-ink">Vous, dans cette console</div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                Vous modélisez votre métier : type métier, version, offres, rôles, règles, opérations. Puis vous créez
                une application et sa clé API. Tout se fait avec votre session (JWT).
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-brand">Temps 2 — Exécution</div>
              <div className="mt-2 text-[15px] font-semibold text-ink">Votre backend, en production</div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                Votre serveur appelle Business Core avec sa clé API pour exécuter des opérations, authentifier vos
                utilisateurs finaux et lire ses traces. Périmètre volontairement restreint.
              </p>
            </div>
          </div>

          <Note ton="info" titre="Cette distinction est la clé de tout">
            La quasi-totalité des erreurs 401/403 rencontrées par les développeurs vient de la confusion entre ces deux
            temps : utiliser une clé API sur une route de conception, ou un JWT sur une route réservée à la clé.
            La section <Code>Authentification</Code> donne le tableau exact de qui peut appeler quoi.
          </Note>
        </section>

        {/* ── Concepts ── */}
        <Section
          id="concepts"
          titre="Concepts clés"
          chapo="Sept notions suffisent à comprendre toute la plateforme. Elles s'emboîtent dans cet ordre."
        >
          <Tableau
            entetes={["Notion", "Ce que c'est", "Où ça vit"]}
            lignes={[
              [<strong key="a">Type métier</strong>, "Le modèle de votre secteur (pharmacie, restaurant, boutique). Il se versionne.", <Code key="b">/v1/business-types</Code>],
              [<strong key="c">Version</strong>, "Une photographie figée de votre modèle. Une fois publiée, elle ne change plus — vos applications en production sont donc à l'abri.", <Code key="d">.../versions/&#123;n&#125;</Code>],
              [<strong key="e">Offre</strong>, "Ce que vous vendez ou fournissez, avec sa forme de prix et ses capacités (stockable, planifiable…).", <Code key="f">.../offers</Code>],
              [<strong key="g">Rôle métier</strong>, "Qui agit : OPERATEUR (agit, se connecte) ou BENEFICIAIRE (reçoit, ne se connecte pas).", <Code key="h">.../roles</Code>],
              [<strong key="i">Règle</strong>, "Une contrainte évaluée automatiquement : condition + effet (bloquer, exiger, alerter…).", <Code key="j">.../rules</Code>],
              [<strong key="k">Opération</strong>, "L'acte métier (vendre, réserver), décomposé en étapes exécutées comme une saga.", <Code key="l">.../operations</Code>],
              [<strong key="m">Application</strong>, "Votre logiciel réel, épinglé à une version publiée. C'est lui qui porte la clé API.", <Code key="n">/v1/applications</Code>],
            ]}
          />

          <SousSection titre="Valeurs autorisées">
            <p className="mt-2 text-sm leading-relaxed text-body">
              Ces énumérations sont celles du moteur — toute autre valeur est rejetée en 400.
            </p>
            <Tableau
              entetes={["Champ", "Valeurs"]}
              lignes={[
                [<Code key="a">categorie</Code>, "OPERATEUR · BENEFICIAIRE"],
                [<Code key="b">formePrix</Code>, "FIXE · GRATUIT · SUR_DEVIS"],
                [<Code key="c">capacites</Code>, "STOCKABLE (seule active aujourd'hui) · PLANIFIABLE, RESERVABLE, RECURRENT : declarees mais pas encore executees par le moteur — elles renvoient 422"],
                [
                  <Code key="d">declencheur</Code>,
                  "AVANT_OPERATION · APRES_OPERATION · AVANT_VENTE · APRES_VENTE · AVANT_ENCAISSEMENT · APRES_ENCAISSEMENT · AVANT_RESERVATION · AVANT_LIVRAISON",
                ],
                [
                  <Code key="e">effet</Code>,
                  <span key="f">
                    <strong>Bloquants</strong> : BLOQUER · EXIGER · VALIDER — <strong>Mutateur</strong> : AJUSTER —{" "}
                    <strong>Traçants</strong> : ALERTER · DEROGER
                  </span>,
                ],
                [
                  <Code key="g">typeEtape</Code>,
                  "VERIFIER_STOCK · ENGAGER_STOCK · EVALUER_REGLES · ENREGISTRER_VENTE · ENCAISSER · EMETTRE_EVENEMENT · ATTACHER_DOCUMENT",
                ],
                [<Code key="h">statut du type</Code>, "BROUILLON · PUBLIE · ARCHIVE"],
                [<Code key="i">cycleVie</Code>, "ACTIVE · SUSPENDUE · FERMEE"],
                [<Code key="j">statut de trace</Code>, "EN_COURS · COMPLETEE · COMPENSEE"],
              ]}
            />
          </SousSection>
        </Section>

        {/* ── Démarrage rapide ── */}
        <Section
          id="demarrage"
          titre="Démarrage rapide"
          chapo="Le chemin complet, de votre compte à votre premier appel en production. Comptez 15 minutes."
        >
          <div className="mt-6 rounded-xl border border-line bg-surface p-6">
            <Etape n={1} titre="Votre compte et votre entreprise">
              Votre compte est celui de BusinessBook. À la première ouverture de la console, vous choisissez
              l&apos;entreprise qui contiendra vos applications ; son nom s&apos;affiche en haut du menu.
            </Etape>
            <Etape n={2} titre="Modéliser un type métier">
              Onglet <strong>Types métier</strong>. Vous décrivez votre secteur une fois, vous le réutilisez pour
              autant d&apos;applications que vous voulez.
            </Etape>
            <Etape n={3} titre="Remplir une version">
              Dans le type, déclarez vos offres, rôles, règles et opérations. Tant que la version est en brouillon,
              tout reste modifiable.
            </Etape>
            <Etape n={4} titre="Publier le type, puis créer et publier sa version">
              La publication fige la version (immuable) et rend le type utilisable. C&apos;est ce qui protège vos
              applications en production d&apos;un changement accidentel.
            </Etape>
            <Etape n={5} titre="Créer l'application">
              Onglet <strong>Applications</strong>. Elle épingle une version publiée : elle exécutera exactement ce
              modèle-là, même si vous continuez à faire évoluer le type ensuite.
            </Etape>
            <Etape n={6} titre="Émettre la clé API">
              Ouvrez l&apos;application, onglet <strong>Clés API</strong>, bouton <strong>+ Créer la clé</strong>. Le
              secret reste consultable ensuite : vous pourrez le revoir et le recopier quand vous voulez.
            </Etape>
            <Etape n={7} titre="Appeler l'API depuis votre backend">
              Votre serveur exécute vos opérations métier avec cette clé. Vous êtes en production.
            </Etape>
          </div>

          <SousSection titre="Se connecter en ligne de commande">
            <p className="mt-2 text-sm leading-relaxed text-body">
              Toutes les commandes de cette page supposent <Code>$API</Code> (ici <Code>{API_BASE}</Code>) et{" "}
              <Code>$JWT</Code> (votre jeton de session). Voici comment les obtenir.
            </p>
            <CodeWindow className="mt-5" filename="connexion.sh" lang="bash" copyText={CODE_LOGIN}>
              {CODE_LOGIN}
            </CodeWindow>
            <Note ton="attention" titre="Durée de vie du jeton">
              Le jeton de session expire au bout d'un moment. Une réponse <Code>401</Code> sur une route qui fonctionnait
              signifie presque toujours qu&apos;il faut refaire un <Code>POST /v1/auth/login</Code>. Dans la console, il suffit de se reconnecter.
            </Note>
          </SousSection>
        </Section>

        {/* ── Guide pas à pas ── */}
        <Section
          id="guide"
          titre="Guide pas à pas"
          chapo="Chaque étape est donnée avec la commande exacte et ce que vous devez obtenir en retour."
        >
          <SousSection id="etape-type" titre="1. Créer un type métier">
            <p className="mt-2 text-sm leading-relaxed text-body">
              Le type naît en <Code>BROUILLON</Code>, <strong>sans aucune version</strong> : tant qu&apos;il
              n&apos;est pas publié, toute création de version est refusée (<Code>409</Code>). Le <Code>code</Code>
              doit être unique chez vous — c&apos;est votre identifiant stable, en majuscules par convention.
            </p>
            <CodeWindow className="mt-5" filename="type-metier.sh" lang="bash" copyText={CODE_TYPE}>
              {CODE_TYPE}
            </CodeWindow>
            <Note ton="danger">
              Un <Code>409 Conflit</Code> signifie que ce <Code>code</Code> existe déjà dans votre espace. Listez vos
              types avec <Code>GET /v1/business-types</Code> avant d&apos;en recréer un.
            </Note>
          </SousSection>

          <SousSection id="etape-version" titre="2. Déclarer le contenu de la version">
            <p className="mt-2 text-sm leading-relaxed text-body">
              C&apos;est ici que vit votre métier. L&apos;ordre recommandé est : <strong>rôles</strong> (pour pouvoir
              les référencer), puis <strong>offres</strong>, puis <strong>règles</strong>, puis{" "}
              <strong>opérations</strong> (qui référencent les deux précédents).
            </p>
            <CodeWindow className="mt-5" filename="contenu-version.sh" lang="bash" copyText={CODE_VERSION}>
              {CODE_VERSION}
            </CodeWindow>
            <Note ton="info" titre="Comment lire une règle">
              Une règle se lit « <em>au moment</em> <Code>declencheur</Code>, <em>si</em> <Code>condition</Code>,{" "}
              <em>alors</em> <Code>effet</Code> ». Un effet <strong>bloquant</strong> (BLOQUER, EXIGER, VALIDER)
              interrompt l&apos;opération avec un <Code>422</Code> ; <Code>AJUSTER</Code> modifie les données en
              vol ; <Code>ALERTER</Code> et <Code>DEROGER</Code> laissent passer en laissant une trace.
            </Note>
          </SousSection>

          <SousSection id="etape-publier" titre="3. Publier">
            <p className="mt-2 text-sm leading-relaxed text-body">
              Deux publications distinctes, dans cet ordre précis : le <strong>type</strong> d&apos;abord,
              la <strong>version</strong> ensuite. C&apos;est la publication du type qui autorise la création de
              versions ; publier la version la rend immuable et utilisable par une application.
            </p>
            <CodeWindow className="mt-5" filename="publier.sh" lang="bash" copyText={CODE_PUBLIER}>
              {CODE_PUBLIER}
            </CodeWindow>
            <Note ton="attention" titre="La publication est définitive">
              Une version publiée ne se modifie plus. Pour faire évoluer votre modèle, créez une{" "}
              <strong>nouvelle version</strong> — vos applications existantes continueront de tourner sur l&apos;ancienne
              tant que vous ne les basculez pas.
            </Note>
          </SousSection>

          <SousSection id="etape-application" titre="4. Créer l'application">
            <p className="mt-2 text-sm leading-relaxed text-body">
              L&apos;application est votre logiciel réel. Elle est créée dans votre entreprise et épingle la version
              publiée que vous lui indiquez.
            </p>
            <CodeWindow className="mt-5" filename="application.sh" lang="bash" copyText={CODE_APP}>
              {CODE_APP}
            </CodeWindow>

            <p className="mt-6 text-sm leading-relaxed text-body">
              Une fois créée, voici tout ce que vous pouvez faire dessus depuis la console :
            </p>
            <Tableau
              entetes={["Action", "Où", "Effet"]}
              lignes={[
                ["Renommer", "Vue d'ensemble", "Change le libellé affiché"],
                ["Cycle de vie", "Vue d'ensemble", <span key="a">ACTIVE → SUSPENDUE (gel temporaire) → FERMEE</span>],
                ["Contrat API", "Configuration API", "URLs de callback et de retour de paiement"],
                ["Profil", "Profil", "Description, logo, couleur — l'identité visuelle"],
                ["Acteurs", "Acteurs", "Rattacher des utilisateurs à un rôle métier"],
                ["Règles locales", "Règles", "Ajouter une contrainte propre à cette application"],
                ["Clés API", "Clés API", "Émettre, renommer, révoquer la clé"],
                ["Archiver", "Vue d'ensemble", "Retire l'application sans détruire son historique"],
              ]}
            />
          </SousSection>

          <SousSection id="etape-cle" titre="5. Obtenir et gérer la clé API">
            <p className="mt-2 text-sm leading-relaxed text-body">
              La clé authentifie <strong>le backend de votre application</strong> auprès de Business Core. Une
              application ne peut avoir qu&apos;<strong>une seule clé active</strong> à la fois.
            </p>

            <div id="cle-workflow" className="mt-6 scroll-mt-24 rounded-xl border border-line bg-surface p-6">
              <div className="text-[15px] font-semibold text-ink">
                Le parcours complet, depuis un compte vide
              </div>
              <p className="mt-1.5 text-[13px] text-muted">
                La clé se trouve au bout de la chaîne : elle appartient à une application, qui appartient à une
                version publiée d&apos;un type métier. Impossible de la générer avant d&apos;avoir franchi ces étapes.
              </p>

              <Etape n={1} titre="Créer le type métier">
                Menu <strong>Types métier</strong> → <strong>Nouveau type</strong>. Saisissez un <strong>code</strong>{" "}
                unique (ex. <Code>PHARMACIE</Code>, en majuscules) et un <strong>nom</strong> lisible. Le type est créé
                en <Code>BROUILLON</Code> avec sa version 1.
              </Etape>
              <Etape n={2} titre="Déclarer les rôles">
                Ouvrez le type → version 1 → <strong>Rôles</strong>. Créez au minimum le rôle qui déclenchera vos
                opérations (ex. <Code>CAISSIER</Code>, catégorie <Code>OPERATEUR</Code>). Un{" "}
                <Code>BENEFICIAIRE</Code> ne se connecte pas.
              </Etape>
              <Etape n={3} titre="Déclarer les offres">
                Onglet <strong>Offres</strong> : ce que votre métier vend ou fournit, avec sa forme de prix
                (<Code>FIXE</Code>, <Code>GRATUIT</Code>, <Code>SUR_DEVIS</Code>) et ses capacités.
              </Etape>
              <Etape n={4} titre="Déclarer les règles">
                Onglet <strong>Règles</strong> : vos contraintes métier. Chacune combine un{" "}
                <Code>declencheur</Code> (quand), une <Code>condition</Code> (si) et un <Code>effet</Code> (alors).
              </Etape>
              <Etape n={5} titre="Déclarer les opérations">
                Onglet <strong>Opérations</strong> : les actes métier (ex. <Code>vente</Code>), avec leurs étapes
                ordonnées. C&apos;est ce que votre backend appellera plus tard.
              </Etape>
              <Etape n={6} titre="Publier le type, puis la version">
                Publiez d&apos;abord la <strong>version</strong> (elle devient immuable), puis le{" "}
                <strong>type</strong>. Tant que ces deux publications ne sont pas faites, le type{" "}
                <strong>n&apos;apparaîtra pas</strong> dans la liste au moment de créer une application.
              </Etape>
              <Etape n={7} titre="Créer l'application">
                Menu <strong>Applications</strong> → <strong>Nouvelle application</strong>. Sélectionnez votre{" "}
                <strong>type métier</strong> dans la liste (seuls les types publiés y figurent), choisissez la{" "}
                <strong>version</strong>, saisissez le <strong>nom</strong> de l&apos;application, puis validez.
              </Etape>
              <Etape n={8} titre="Générer la clé">
                Ouvrez l&apos;application → onglet <strong>Clés API</strong>. Donnez un nom (optionnel, ex.{" "}
                <Code>Production</Code>) puis cliquez sur <strong>+ Créer la clé</strong>. Le secret s&apos;affiche
                immédiatement, avec un bouton <strong>Copier</strong>.
              </Etape>
              <Etape n={9} titre="Récupérer le X-BC-Client-Id">
                Ce n&apos;est <strong>pas</strong> l&apos;identifiant de l&apos;application : c&apos;est votre{" "}
                <Code>developerId</Code>, obtenu via <Code>GET /v1/auth/me</Code>. Il est le même pour toutes vos
                clés.
              </Etape>
            </div>

            <p className="mt-8 text-sm leading-relaxed text-body">
              L&apos;équivalent en ligne de commande, si vous préférez automatiser :
            </p>
            <CodeWindow className="mt-4" filename="cle-api.sh" lang="bash" copyText={CODE_CLE}>
              {CODE_CLE}
            </CodeWindow>

            <div id="cle-retrouver" className="mt-10 scroll-mt-24">
              <h4 className="text-[15px] font-semibold text-ink">
                Retrouver le secret d&apos;une clé existante
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-body">
                Le secret n&apos;est <strong>pas</strong> à usage unique : il est stocké chiffré et reste consultable
                par le propriétaire de l&apos;application, autant de fois que nécessaire.
              </p>
              <ul className="mt-3 space-y-2 pl-5 text-sm leading-relaxed text-body">
                <li className="list-disc">
                  <strong>Depuis la console</strong> : application → onglet <strong>Clés API</strong>. Le secret est
                  masqué par des points ; cliquez sur l&apos;<strong>icône œil</strong> pour le révéler, ou
                  directement sur <strong>Copier</strong> pour le mettre dans le presse-papiers sans l&apos;afficher.
                </li>
                <li className="list-disc">
                  <strong>Depuis l&apos;API</strong> : <Code>GET /v1/applications/&#123;id&#125;/api-keys</Code>{" "}
                  renvoie le champ <Code>apiKey</Code> avec le secret complet, en plus des métadonnées (nom, statut,
                  date de création, dernier usage).
                </li>
              </ul>
              <Note ton="attention" titre="Une exception : les clés anciennes">
                Les clés émises <em>avant</em> l&apos;activation du stockage chiffré ne sont pas ré-affichables — le
                champ <Code>apiKey</Code> vaut alors <Code>null</Code> et la console indique explicitement que la clé
                ne peut plus être révélée. Dans ce cas seulement, révoquez-la et recréez-en une.
              </Note>
            </div>

            <SousSection titre="Gérer la clé au quotidien">
              <Tableau
                entetes={["Action", "Dans la console", "Par l'API"]}
                lignes={[
                  ["Créer", "Onglet Clés API → + Créer la clé", <Code key="a">POST .../api-keys</Code>],
                  ["Revoir le secret", "Icône œil, ou bouton Copier", <Code key="b">GET .../api-keys</Code>],
                  ["Renommer", "Lien Renommer à côté du nom", <Code key="c">PATCH .../api-keys</Code>],
                  ["Révoquer", "Bouton Révoquer, puis confirmer", <Code key="d">POST .../api-keys:revoke</Code>],
                ]}
              />
              <p className="mt-5 text-sm leading-relaxed text-body">
                La console affiche aussi la <strong>date de création</strong> et la{" "}
                <strong>date de dernier usage</strong> de la clé — pratique pour repérer une clé oubliée ou vérifier
                qu&apos;un déploiement l&apos;utilise bien.
              </p>
            </SousSection>

            <Note ton="attention" titre="X-BC-Client-Id n'est pas l'identifiant de l'application">
              C&apos;est votre <Code>developerId</Code> (via <Code>GET /v1/auth/me</Code>). Il est identique pour
              toutes vos clés ; c&apos;est le <em>secret</em> qui change d&apos;une application à l&apos;autre.
              Envoyer l&apos;identifiant de l&apos;application ici donne un <Code>401</Code>.
            </Note>

            <Note ton="danger" titre="Rotation d'une clé compromise">
              Révoquez-la (<Code>POST /v1/applications/&#123;id&#125;/api-keys:revoke</Code> — effet{" "}
              <strong>immédiat</strong>), puis créez-en une nouvelle et déployez-la. Comme une application ne peut
              porter qu&apos;une clé active, prévoyez la courte interruption entre les deux : l&apos;ancienne cesse de
              fonctionner dès la révocation, avant que la nouvelle ne soit en place.
            </Note>
          </SousSection>
        </Section>

        {/* ── Authentification ── */}
        <Section
          id="authentification"
          titre="Authentification"
          chapo="Deux voies, deux périmètres strictement séparés. C'est le point à maîtriser avant tout le reste."
        >
          <Tableau
            entetes={["Voie", "En-têtes", "Qui l'utilise", "Périmètre"]}
            lignes={[
              [
                <strong key="a">JWT développeur</strong>,
                <Code key="b">Authorization: Bearer</Code>,
                "Vous, via la console",
                "Toute la conception : types, versions, applications, clés, acteurs, tableau de bord",
              ],
              [
                <strong key="c">Clé API</strong>,
                <span key="d">
                  <Code>X-BC-Client-Id</Code> + <Code>X-BC-Api-Key</Code>
                </span>,
                "Le backend de votre application",
                "Exécution uniquement : opérations, traces, transactions, acteurs, synchronisation",
              ],
              [
                <strong key="e">JWT acteur</strong>,
                <Code key="f">Authorization: Bearer</Code>,
                "Un utilisateur final connecté",
                <span key="g">
                  Son propre contexte (<Code>actors/me</Code>)
                </span>,
              ],
            ]}
          />

          <Note ton="danger" titre="La clé API ne peut PAS gérer la plateforme">
            C&apos;est volontaire : une clé volée ne doit jamais permettre de créer des types métier, des applications
            ou d&apos;autres clés. Toute tentative d&apos;appeler une route de conception avec une clé API renvoie{" "}
            <Code>401</Code>. Les seules routes ouvertes à la clé sont celles listées dans{" "}
            <a href="#reference" className="font-medium text-brand underline-offset-2 hover:underline">
              Référence API → Exécution
            </a>
            .
          </Note>

          <Note ton="attention" titre="Deux routes refusent explicitement le JWT">
            <Code>actors:register</Code> et <Code>actors:login</Code> n&apos;acceptent <strong>que</strong> la clé API.
            Un JWT y donne un <Code>403</Code> avec le message « Cette route n&apos;accepte que la clé API de
            l&apos;application ». La raison : ces routes déclenchent une connexion d&apos;utilisateur final, et la
            plateforme veut savoir sans ambiguïté quel backend l&apos;a demandée.
          </Note>

          <SousSection titre="Préfixes d'URL : /v1/applications ou /v1/businesses ?">
            <p className="mt-2 text-sm leading-relaxed text-body">
              Les deux désignent la même chose. Seuls les appels faits avec une clé API ont une adresse unique.
            </p>
            <Tableau
              entetes={["Famille de routes", "Préfixes acceptés"]}
              lignes={[
                ["Gérer et consulter : l'application, ses clés, son contrat, ses règles, ses opérations, ses acteurs, ses traces", <span key="a"><Code>/v1/applications</Code> ou <Code>/v1/businesses</Code></span>],
                ["Appeler avec une clé API : exécuter une opération, inscrire ou connecter un acteur, lire traces et transactions", <span key="b"><Code>/v1/businesses</Code> <strong>uniquement</strong></span>],
              ]}
            />
            <Note ton="info">
              En cas de doute, utilisez <Code>/v1/businesses</Code> : ce préfixe fonctionne sur{" "}
              <strong>toutes</strong> les routes liées à une application.
            </Note>
          </SousSection>
        </Section>

        {/* ── Runtime ── */}
        <Section
          id="runtime"
          titre="Intégrer votre backend"
          chapo="Ce que votre serveur fait en production, une fois la clé en poche."
        >
          <SousSection titre="Exécuter une opération">
            <p className="mt-2 text-sm leading-relaxed text-body">
              C&apos;est l&apos;appel central. Business Core déroule les étapes déclarées, évalue vos règles au moment
              prévu, et compense automatiquement si une étape échoue.
            </p>
            <CodeWindow className="mt-5" filename="executer.sh" lang="bash" copyText={CODE_RUNTIME}>
              {CODE_RUNTIME}
            </CodeWindow>

            <Tableau
              entetes={["Réponse", "Signification", "Ce que vous faites"]}
              lignes={[
                [<Code key="a">200</Code>, <span key="b">Terminée (<Code>COMPLETEE</Code>)</span>, "Vous avez le résultat et l'identifiant de transaction"],
                [<Code key="c">202</Code>, <span key="d">Acceptée, différée (<Code>EN_COURS</Code>)</span>, "Interrogez l'URL de trace fournie jusqu'au statut final"],
                [<Code key="e">422</Code>, "Une règle bloquante s'est déclenchée", "Lisez violatedRule et corrigez la demande"],
                [<Code key="g">403</Code>, "La personne désignée n'a pas le rôle déclencheur", <span key="h">Rattachez-la à ce rôle, et désignez-la dans <Code>X-BC-On-Behalf-Of</Code></span>],
                [<Code key="f">402</Code>, "Quota mensuel atteint", "Changez de plan pour reprendre les appels"],
              ]}
            />

            <Note ton="info" titre="Idempotence : protégez-vous des doublons">
              Envoyez un en-tête <Code>Idempotency-Key</Code> unique par action métier. Si le réseau vous fait rejouer
              la même requête, l&apos;opération ne sera pas exécutée deux fois. Indispensable pour tout ce qui
              encaisse ou engage du stock.
            </Note>
          </SousSection>

          <SousSection titre="Authentifier vos utilisateurs finaux">
            <p className="mt-2 text-sm leading-relaxed text-body">
              Vos utilisateurs (caissier, pharmacien…) sont des <strong>acteurs métier</strong>. Business Core délègue
              leur identité auprès de la plateforme : vous ne stockez jamais leur mot de passe. Un même compte peut servir dans
              plusieurs applications.
            </p>
            <CodeWindow className="mt-5" filename="acteurs.sh" lang="bash" copyText={CODE_ACTEUR}>
              {CODE_ACTEUR}
            </CodeWindow>
            <Note ton="attention">
              Seuls les rôles de catégorie <Code>OPERATEUR</Code> peuvent s&apos;inscrire et se connecter. Un{" "}
              <Code>BENEFICIAIRE</Code> (un patient, un client) n&apos;a pas d&apos;identifiants : vous le rattachez
              depuis la console via <Code>POST /v1/businesses/&#123;id&#125;/actors</Code>. Tenter d&apos;inscrire un
              bénéficiaire renvoie <Code>422</Code>.
            </Note>
          </SousSection>

          <SousSection titre="Fonctionner hors ligne (synchronisation)">
            <p className="mt-2 text-sm leading-relaxed text-body">
              Si votre terminal doit travailler sans réseau, <Code>/v1/sync</Code> vous donne un journal de
              changements incrémental. L&apos;application ciblée est déduite de votre clé — jamais d&apos;un paramètre.
            </p>
            <CodeWindow className="mt-5" filename="sync.sh" lang="bash" copyText={CODE_SYNC}>
              {CODE_SYNC}
            </CodeWindow>
          </SousSection>

          <SousSection titre="Bonnes pratiques d'intégration">
            <ul className="mt-3 space-y-2.5 pl-5 text-sm leading-relaxed text-body">
              <li className="list-disc">
                <strong>Ne mettez jamais la clé côté navigateur.</strong> Elle vit uniquement dans votre backend, dans
                une variable d&apos;environnement ou un coffre à secrets.
              </li>
              <li className="list-disc">
                <strong>Une clé par application</strong>, jamais partagée entre deux applications : la révocation de
                l&apos;une ne doit pas couper l&apos;autre.
              </li>
              <li className="list-disc">
                <strong>Traitez le 202 comme un cas normal</strong>, pas comme une erreur : une opération différée est
                un succès qui n&apos;a pas encore de résultat.
              </li>
              <li className="list-disc">
                <strong>Journalisez le <Code>traceId</Code></strong> de chaque appel : c&apos;est ce qui vous permettra
                de retrouver l&apos;exécution exacte dans l&apos;onglet Audit.
              </li>
              <li className="list-disc">
                <strong>Remontez votre télémétrie</strong> via <Code>POST /v1/telemetry/requests</Code> : elle
                n&apos;est ni facturée ni soumise au quota, et alimente votre tableau de bord.
              </li>
            </ul>
          </SousSection>
        </Section>

        {/* ── Référence ── */}
        <Section
          id="reference"
          titre="Référence API"
          chapo="Toutes les routes que vous pouvez appeler, avec le mode d'authentification exigé par chacune."
        >
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-subtle px-4 py-3 text-[12.5px] text-muted">
            <span className="font-semibold text-ink">Légende :</span>
            <span className="flex items-center gap-1.5">
              <AuthBadge mode="public" /> aucun en-tête
            </span>
            <span className="flex items-center gap-1.5">
              <AuthBadge mode="jwt" /> votre session
            </span>
            <span className="flex items-center gap-1.5">
              <AuthBadge mode="cle" /> clé API seule
            </span>
            <span className="flex items-center gap-1.5">
              <AuthBadge mode="jwt-ou-cle" /> les deux
            </span>
          </div>

          <SousSection titre="Conception — depuis la console (JWT)">
            <p className="mt-2 text-[13.5px] text-muted">
              Ces routes construisent et administrent votre plateforme. Une clé API y est refusée.
            </p>
            {ENDPOINTS_CONSOLE.map((g) => (
              <GroupeEndpoints key={g.group} groupe={g} />
            ))}
          </SousSection>

          <SousSection titre="Exécution — depuis votre backend (clé API)">
            <p className="mt-2 text-[13.5px] text-muted">
              La surface complète accessible à une clé API. Tout ce qui n&apos;est pas listé ici lui est fermé.
            </p>
            {ENDPOINTS_RUNTIME.map((g) => (
              <GroupeEndpoints key={g.group} groupe={g} />
            ))}
          </SousSection>
        </Section>

        {/* ── Erreurs ── */}
        <Section
          id="erreurs"
          titre="Erreurs & dépannage"
          chapo="Toutes les erreurs suivent la norme RFC 7807. Voici comment les lire, et quoi faire pour chacune."
        >
          <p className="mt-4 text-sm leading-relaxed text-body">
            Le corps d&apos;une erreur est toujours un <Code>application/problem+json</Code> contenant au minimum{" "}
            <Code>title</Code>, <Code>status</Code> et <Code>detail</Code>. Les erreurs métier ajoutent des champs
            exploitables par votre code : <Code>violatedRule</Code>, <Code>requiredAction</Code>,{" "}
            <Code>requiredDocument</Code>.
          </p>
          <CodeWindow className="mt-5" filename="erreur.http" lang="http" copyText={CODE_ERREUR}>
            {CODE_ERREUR}
          </CodeWindow>

          <SousSection titre="Que faire selon le code">
            <Tableau
              entetes={["Code", "Ce qui s'est passé", "Comment le corriger"]}
              lignes={[
                [
                  <Code key="a">400</Code>,
                  "Corps de requête invalide : champ manquant, ou valeur hors énumération",
                  <span key="b">
                    Comparez votre payload aux valeurs autorisées de la section <em>Concepts clés</em>
                  </span>,
                ],
                [
                  <Code key="c">401</Code>,
                  "Jeton expiré/invalide, clé inconnue ou révoquée, ou clé utilisée sur une route de conception",
                  "Re-loguez-vous ; vérifiez que X-BC-Client-Id est bien votre developerId ; vérifiez que la route accepte les clés",
                ],
                [
                  <Code key="d">402</Code>,
                  "Quota mensuel de votre plan atteint (trafic par clé API uniquement)",
                  "Passez à un plan supérieur — la console reste accessible même bloqué",
                ],
                [
                  <Code key="e">403</Code>,
                  "Rôle déclencheur manquant (ROLE_DECLENCHEUR_REQUIS), route réservée à la clé API appelée avec un JWT, ou acteur non rattaché",
                  "Désignez la personne dans X-BC-On-Behalf-Of et vérifiez son rattachement ; utilisez la clé API pour actors:login / actors:register",
                ],
                [
                  <Code key="f">404</Code>,
                  "Ressource inexistante, ou adresse mal écrite",
                  <span key="g">
                    Vérifiez l&apos;identifiant, puis essayez <Code>/v1/businesses</Code> au lieu de{" "}
                    <Code>/v1/applications</Code>
                  </span>,
                ],
                [
                  <Code key="h">409</Code>,
                  "Conflit : code de type déjà pris, clé déjà active, acteur déjà rattaché",
                  "Listez l'existant avant de créer ; révoquez la clé active avant d'en émettre une autre",
                ],
                [
                  <Code key="i">422</Code>,
                  "Une règle métier bloquante s'est déclenchée, ou une contrainte du modèle n'est pas respectée",
                  <span key="j">
                    Lisez <Code>violatedRule</Code> : c&apos;est le nom exact de ce qui a bloqué
                  </span>,
                ],
                [
                  <Code key="k">502</Code>,
                  "La plateforme a refusé la demande ou n'a pas répondu correctement",
                  <span key="l">
                    Lisez <Code>kernelErrorCode</Code> dans le corps ; réessayez, puis signalez si cela persiste
                  </span>,
                ],
                [
                  <Code key="m">503</Code>,
                  "Service d'authentification momentanément indisponible",
                  "Réessayez dans quelques instants — c'est transitoire",
                ],
              ]}
            />
          </SousSection>

          <SousSection titre="Codes violatedRule que vous rencontrerez">
            <Tableau
              entetes={["Code", "Signification"]}
              lignes={[
                [<Code key="a">ROLE_DECLENCHEUR_REQUIS</Code>, "L'opération exige un rôle déclencheur que l'appelant n'a pas"],
                [<Code key="b">IDEMPOTENCE_EN_COURS</Code>, "Une exécution avec la même Idempotency-Key est déjà en cours"],
                [<Code key="c">IDEMPOTENCE_COMPENSEE</Code>, "La précédente exécution avec cette clé a été compensée (annulée)"],
                [<Code key="d">OPERATION_NOM_UNIQUE_PAR_VERSION</Code>, "Une opération porte déjà ce nom dans cette version"],
                [<Code key="e">PLAN_INCONNU</Code>, "Le code de plan demandé n'existe pas au catalogue"],
                [<Code key="f">PLAN_INCHANGE</Code>, "Vous demandez le plan sur lequel vous êtes déjà"],
                [<Code key="g">PAYER_REFERENCE_MANQUANT</Code>, "Numéro mobile money absent lors d'un changement de plan"],
                [<Code key="h">AUCUN_PAIEMENT_EN_ATTENTE</Code>, "Finalisation demandée sans paiement en cours"],
                [<Code key="i">PAIEMENT_REFUSE</Code>, "L'opérateur mobile money a refusé la transaction"],
              ]}
            />
          </SousSection>

          <SousSection titre="Symptômes fréquents">
            <div className="mt-4 space-y-4">
              {[
                {
                  q: "Ma clé API renvoie 401 alors qu'elle vient d'être créée",
                  r: (
                    <>
                      Dans neuf cas sur dix, <Code>X-BC-Client-Id</Code> contient l&apos;identifiant de
                      l&apos;application au lieu de votre <Code>developerId</Code>. Récupérez-le avec{" "}
                      <Code>GET /v1/auth/me</Code>. Sinon, vérifiez que vous n&apos;appelez pas une route de conception
                      (types métier, création d&apos;application…), qui est fermée aux clés.
                    </>
                  ),
                },
                {
                  q: "J'obtiens 403 « Rôle requis pour déclencher l'opération »",
                  r: (
                    <>
                      L&apos;opération a un rôle déclencheur : envoyez dans <Code>X-BC-On-Behalf-Of</Code> l&apos;
                      <Code>acteurKernelId</Code> d&apos;une personne qui a ce rôle dans votre application. Si votre
                      application contrôle elle-même qui agit, déclarez l&apos;opération sans rôle déclencheur.
                    </>
                  ),
                },
                {
                  q: "Impossible de créer une application : le type n'apparaît pas",
                  r: (
                    <>
                      Il faut <strong>deux</strong> publications : celle de la version <em>et</em> celle du type. Un
                      type resté en <Code>BROUILLON</Code>, ou dont aucune version n&apos;est publiée, ne peut pas
                      porter d&apos;application.
                    </>
                  ),
                },
                {
                  q: "409 à la création d'une clé API",
                  r: (
                    <>
                      Une clé est déjà active pour cette application — la limite est de une. Révoquez-la avec{" "}
                      <Code>POST /v1/applications/&#123;id&#125;/api-keys:revoke</Code>, puis créez la nouvelle.
                    </>
                  ),
                },
                {
                  q: "J'ai perdu le secret de ma clé",
                  r: (
                    <>
                      Vous pouvez le retrouver : ouvrez l&apos;application → onglet <strong>Clés API</strong> et
                      cliquez sur l&apos;icône œil (ou sur <strong>Copier</strong>). En API,{" "}
                      <Code>GET /v1/applications/&#123;id&#125;/api-keys</Code> renvoie le champ <Code>apiKey</Code>.
                      Seule exception : les clés créées avant le stockage chiffré renvoient <Code>null</Code> — dans
                      ce cas seulement, révoquez et recréez.
                    </>
                  ),
                },
                {
                  q: "Mon opération renvoie 202 et je ne sais pas quoi en faire",
                  r: (
                    <>
                      Elle a été déclarée <Code>differe: true</Code> : elle s&apos;exécute en arrière-plan. Le corps
                      contient un <Code>traceId</Code> et une URL de suivi ; interrogez-la jusqu&apos;à obtenir{" "}
                      <Code>COMPLETEE</Code> ou <Code>COMPENSEE</Code>.
                    </>
                  ),
                },
                {
                  q: "Toutes mes requêtes renvoient 402",
                  r: (
                    <>
                      Le quota mensuel de votre plan est épuisé. Seul le trafic par clé API est bloqué : votre console
                      reste accessible pour changer de plan depuis l&apos;onglet{" "}
                      <strong>Tarifs &amp; Consommation</strong>.
                    </>
                  ),
                },
              ].map((item) => (
                <div key={item.q} className="rounded-lg border border-line bg-surface p-4">
                  <div className="text-[14px] font-semibold text-ink">{item.q}</div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-body">{item.r}</p>
                </div>
              ))}
            </div>
          </SousSection>
        </Section>

        {/* ── Quotas ── */}
        <Section
          id="quotas"
          titre="Quotas & plans"
          chapo="Ce qui est compté, ce qui ne l'est pas, et ce qui se passe quand la limite est atteinte."
        >
          <ul className="mt-4 space-y-2.5 pl-5 text-sm leading-relaxed text-body">
            <li className="list-disc">
              Seules les requêtes authentifiées <strong>par clé API</strong> consomment votre quota mensuel. Votre
              navigation dans la console n&apos;est jamais facturée.
            </li>
            <li className="list-disc">
              La télémétrie (<Code>POST /v1/telemetry/requests</Code>) est exclue du comptage et n&apos;est jamais
              bloquée : vous gardez la visibilité sur votre trafic même à quota atteint.
            </li>
            <li className="list-disc">
              À la limite, les appels par clé reçoivent <Code>402 Payment Required</Code>. Une requête bloquée
              n&apos;est pas comptabilisée.
            </li>
            <li className="list-disc">
              La console reste pleinement accessible même bloqué — c&apos;est précisément là que vous changez de plan.
            </li>
          </ul>
          <Note ton="info">
            Le détail de votre consommation, plan par plan, est dans l&apos;onglet{" "}
            <strong>Tarifs &amp; Consommation</strong>. Le catalogue public est lisible sans authentification via{" "}
            <Code>GET /v1/plans</Code>.
          </Note>
        </Section>

        <div className="mt-16 border-t border-line pt-6 text-[13px] text-muted">
          Cette documentation décrit l&apos;API telle qu&apos;elle est réellement implémentée. Si un comportement
          diverge de ce qui est écrit ici, c&apos;est un bug — signalez-le.
        </div>
      </div>
    </div>
  );
}
