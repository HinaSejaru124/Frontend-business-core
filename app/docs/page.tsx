import Container from "@/components/Container";
import CodeWindow from "@/components/CodeWindow";
import HttpBadge from "@/components/HttpBadge";
import DocsNav, { type DocsNavItem } from "@/components/DocsNav";
import { ButtonLink } from "@/components/Button";
import { ENDPOINTS_CONSOLE, ENDPOINTS_RUNTIME, AUTH_LABEL } from "@/lib/endpoints";
import { cn } from "@/lib/cn";

/**
 * Documentation PUBLIQUE (visiteur non connecté) — aperçu fidèle, pas un doublon.
 *
 * Elle doit rester cohérente avec la documentation développeur complète (`/console/docs`) : mêmes
 * chemins, mêmes en-têtes, même modèle d'authentification. Elle était désynchronisée (l'inscription
 * y envoyait encore un `planCode`, champ retiré de l'API depuis que tout compte démarre en gratuit,
 * et l'exemple d'appel par clé API portait sur une route réservée au JWT).
 */
const CODE_INSCRIPTION = `# 1. Créer votre compte développeur (public) — toujours sur le plan gratuit
curl -X POST $API/v1/registration \\
  -H "Content-Type: application/json" \\
  -d '{ "firstName": "Miguel", "lastName": "Techlan",
        "email": "dev@exemple.com", "password": "••••••",
        "entreprise": "Techfast Technologies" }'

# → { "plan": "FREE", "message": "Compte créé. Vérifiez votre email…" }`;

const CODE_LOGIN = `# 2. Vérifiez votre e-mail (lien envoyé par le Kernel), puis connectez-vous
curl -X POST $API/v1/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{ "principal": "dev@exemple.com", "password": "••••••" }'

# → { "accessToken": "eyJ...", "owner": true }`;

// La clé API n'ouvre QUE la surface d'exécution (cf. ROUTES_INTEGRATION_TERMINAL dans SecurityConfig) :
// l'exemple doit donc porter sur une route runtime. L'ancien exemple appelait /v1/business-types, qui
// est réservé au JWT — il renvoyait 401 à quiconque le copiait.
const CODE_CLE = `# Appel machine-à-machine : surface d'exécution uniquement
curl -X POST "$API/v1/businesses/<applicationId>/operations/vente:execute" \\
  -H "X-BC-Client-Id: <developerId>" \\
  -H "X-BC-Api-Key: <apiKey>" \\
  -H "Content-Type: application/json" \\
  -d '{ "parametres": { "quantite": 2 } }'`;

const CODE_ERROR = `HTTP/1.1 422 Unprocessable Entity
Content-Type: application/problem+json

{
  "type": "about:blank",
  "title": "Règle métier violée",
  "status": 422,
  "detail": "Un document ordonnance est requis pour cette vente.",
  "violatedRule": "ORDONNANCE_REQUISE"
}`;

/** Sommaire de la page publique — sections propres à cette page (la doc développeur a les siennes). */
const SOMMAIRE: DocsNavItem[] = [
  { id: "demarrage", label: "Démarrage rapide" },
  { id: "authentification", label: "Authentification" },
  { id: "reference", label: "Référence API" },
  { id: "erreurs", label: "Format d'erreur" },
];

export default function DocsPage() {
  return (
    <Container className="grid gap-12 py-12 md:py-16 lg:grid-cols-[220px_1fr]">
      {/* Sidebar (scroll-spy) */}
      <aside className="hidden lg:block">
        <DocsNav items={SOMMAIRE} />
      </aside>

      {/* Contenu */}
      <div className="min-w-0 max-w-3xl">
        <section id="demarrage" className="scroll-mt-24">
          <h1 className="font-display text-3xl font-bold text-ink">Documentation</h1>
          <p className="mt-4 text-lg text-muted">
            Business Core expose un modèle métier piloté par les données. Déclarez vos types, offres et
            règles, puis exécutez vos opérations — le tout au-dessus du Kernel.
          </p>

          <div className="mt-6 border-l-2 border-brand bg-tint px-4 py-3 text-sm leading-relaxed text-body">
            Cette page est un aperçu. Le <strong className="text-ink">guide complet</strong> — parcours pas
            à pas, référence détaillée et dépannage — est disponible dans votre console une fois connecté.
          </div>

          <h2 className="mt-12 font-display text-xl font-semibold text-ink">Démarrage rapide</h2>
          <p className="mt-3 text-sm leading-relaxed text-body">
            Créez votre compte, connectez-vous, modélisez un type métier, créez une application, puis
            générez sa clé API. La base d&apos;URL est configurable via{" "}
            <code className="bg-subtle px-1 font-mono text-[13px] text-ink">NEXT_PUBLIC_API_BASE_URL</code>.
          </p>
          <CodeWindow className="mt-5" filename="inscription.sh" lang="bash" copyText={CODE_INSCRIPTION}>
            {CODE_INSCRIPTION}
          </CodeWindow>
          <CodeWindow className="mt-4" filename="login.sh" lang="bash" copyText={CODE_LOGIN}>
            {CODE_LOGIN}
          </CodeWindow>
        </section>

        <section id="authentification" className="mt-14 scroll-mt-24">
          <h2 className="font-display text-xl font-semibold text-ink">Authentification</h2>
          <p className="mt-3 text-sm leading-relaxed text-body">
            Deux voies, deux périmètres strictement séparés :
          </p>
          <ul className="mt-3 space-y-2.5 pl-5 text-sm leading-relaxed text-body">
            <li className="list-disc">
              <strong className="text-ink">JWT développeur</strong> (
              <code className="bg-subtle px-1 font-mono text-[13px] text-ink">Authorization: Bearer</code>) —
              toute la conception : types métier, versions, applications, clés API, tableau de bord.
            </li>
            <li className="list-disc">
              <strong className="text-ink">Clé API</strong> (
              <code className="bg-subtle px-1 font-mono text-[13px] text-ink">X-BC-Client-Id</code>, votre{" "}
              <code className="font-mono text-[13px]">developerId</code> obtenu via{" "}
              <code className="font-mono text-[13px]">GET /v1/auth/me</code>, et{" "}
              <code className="bg-subtle px-1 font-mono text-[13px] text-ink">X-BC-Api-Key</code>, le secret
              de l&apos;application) — <strong className="text-ink">l&apos;exécution uniquement</strong> :
              opérations, traces, transactions, acteurs, synchronisation.
            </li>
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Une clé API ne peut jamais créer de type métier, d&apos;application ni d&apos;autre clé : c&apos;est
            volontaire, une clé compromise ne doit pas permettre d&apos;administrer la plateforme.
          </p>
          <CodeWindow className="mt-5" filename="appel-machine.sh" lang="bash" copyText={CODE_CLE}>
            {CODE_CLE}
          </CodeWindow>
        </section>

        <section id="reference" className="mt-14 scroll-mt-24">
          <h2 className="font-display text-xl font-semibold text-ink">Référence API</h2>
          <p className="mt-3 text-sm leading-relaxed text-body">
            Les endpoints exposés par le backend, avec le mode d&apos;authentification exigé par chacun.
          </p>

          {[
            { titre: "Conception — depuis la console (JWT)", groupes: ENDPOINTS_CONSOLE },
            { titre: "Exécution — depuis votre backend (clé API)", groupes: ENDPOINTS_RUNTIME },
          ].map((bloc) => (
            <div key={bloc.titre} className="mt-8">
              <h3 className="font-display text-base font-semibold text-ink">{bloc.titre}</h3>
              <div className="mt-4 space-y-8">
                {bloc.groupes.map((group) => (
                  <div key={group.group}>
                    <h4 className="font-mono text-[12px] uppercase tracking-wider text-muted">
                      {group.group}
                    </h4>
                    <div className="mt-3 border border-line">
                      {group.items.map((ep, i) => (
                        <div
                          key={ep.method + ep.path}
                          className={cn(
                            "flex flex-col gap-1.5 px-4 py-3",
                            i !== 0 && "border-t border-line"
                          )}
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <HttpBadge method={ep.method} />
                            <code className="break-all font-mono text-[12.5px] text-ink">{ep.path}</code>
                            <span className="ml-auto whitespace-nowrap font-mono text-[10.5px] text-muted">
                              {AUTH_LABEL[ep.auth]}
                            </span>
                          </div>
                          <span className="text-[13px] leading-relaxed text-muted">{ep.usage}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section id="erreurs" className="mt-14 scroll-mt-24">
          <h2 className="font-display text-xl font-semibold text-ink">Format d&apos;erreur</h2>
          <p className="mt-3 text-sm leading-relaxed text-body">
            Les erreurs suivent la norme <strong>RFC 7807</strong>{" "}
            (<code className="bg-subtle px-1 font-mono text-[13px] text-ink">application/problem+json</code>), enrichies
            de champs métier (<code className="bg-subtle px-1 font-mono text-[13px] text-ink">violatedRule</code>,{" "}
            <code className="bg-subtle px-1 font-mono text-[13px] text-ink">requiredAction</code>…).
          </p>
          <CodeWindow className="mt-5" filename="erreur.http" lang="http" copyText={CODE_ERROR}>
            {CODE_ERROR}
          </CodeWindow>

          <div className="mt-10 border border-line bg-white p-6">
            <h3 className="font-display text-base font-semibold text-ink">Aller plus loin</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Guide pas à pas, gestion des clés, intégration de votre backend et dépannage complet :
              tout est dans la documentation de votre console.
            </p>
            <ButtonLink href="/login?tab=register" className="mt-5">
              Créer un compte gratuit
            </ButtonLink>
          </div>
        </section>
      </div>
    </Container>
  );
}
