import CodeWindow from "@/components/CodeWindow";
import Container from "@/components/Container";
import { ButtonLink } from "@/components/Button";
import { API_BASE } from "@/lib/api";

const VENTE = `curl -X POST "${API_BASE}/v1/businesses/$ID/operations/vente:execute" \\
  -H "X-BC-Client-Id: $CLIENT" \\
  -H "X-BC-Api-Key: $CLE" \\
  -H "Idempotency-Key: vente-0042" \\
  -H "Content-Type: application/json" \\
  -d '{ "parametres": { "offreId": "…", "quantite": 2 } }'`;

const REFUS = `HTTP/1.1 422
Content-Type: application/problem+json

{
  "title": "Règle métier violée",
  "detail": "Une ordonnance est requise pour cette vente.",
  "violatedRule": "ORDONNANCE_REQUISE"
}`;

const ETAPES = [
  {
    titre: "Décrivez l'activité",
    texte: "Un type métier réunit les rôles, les offres, les règles et les opérations. Une version publiée ne change plus : vos applications ne sont jamais surprises.",
  },
  {
    titre: "Créez une application",
    texte: "Elle appartient à votre entreprise et suit la version que vous choisissez. Sa clé d'API identifie votre serveur ; vous la remplacez quand vous voulez.",
  },
  {
    titre: "Exécutez les opérations",
    texte: "Votre serveur envoie la vente ou la réservation. Le moteur contrôle les règles, calcule le montant, enregistre, et annule tout si une étape échoue.",
  },
];

const GARANTIES = [
  ["Rejouer sans risque", "La même demande envoyée deux fois avec la même clé d'idempotence n'est enregistrée qu'une fois."],
  ["Des refus clairs", "Chaque refus dit quelle règle bloque, avec un code stable que votre programme peut lire."],
  ["Des données séparées", "La base elle-même empêche une entreprise de lire celles d'une autre."],
  ["Un historique complet", "Chaque opération garde sa trace : qui, quand, combien, avec quel résultat."],
];

export default function DeveloppeursPage() {
  return (
    <>
      <Container className="grid items-center gap-10 py-14 md:py-20 lg:grid-cols-2">
        <div>
          <h1 className="text-4xl font-bold leading-tight md:text-5xl">Les ventes et les réservations de votre application, sans tout réécrire</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted">
            Business Core est le moteur qui fait fonctionner les activités de BusinessBook. Décrivez la vôtre en données,
            puis appelez-le depuis votre caisse, votre site ou votre application mobile.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/console">Ouvrir ma console</ButtonLink>
            <ButtonLink href="/docs" variant="secondary">Lire la documentation</ButtonLink>
          </div>
          <p className="mt-4 text-sm text-muted">Votre compte BusinessBook suffit. Vous commencez avec le forfait gratuit.</p>
        </div>
        <CodeWindow filename="Enregistrer une vente" lang="bash" copyText={VENTE}>{VENTE}</CodeWindow>
      </Container>

      <section className="border-y border-line bg-subtle py-14 md:py-20">
        <Container>
          <h2 className="text-2xl font-bold md:text-3xl">De l&apos;idée au premier appel</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {ETAPES.map((e, i) => (
              <li key={e.titre} className="rounded-xl border border-line bg-surface p-6">
                <h3 className="text-lg font-semibold">{i + 1}. {e.titre}</h3>
                <p className="mt-2 leading-relaxed text-muted">{e.texte}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Container className="grid items-start gap-10 py-14 md:py-20 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold md:text-3xl">Ce que le moteur garantit</h2>
          <dl className="mt-6 space-y-5">
            {GARANTIES.map(([titre, texte]) => (
              <div key={titre}>
                <dt className="font-semibold text-ink">{titre}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{texte}</dd>
              </div>
            ))}
          </dl>
        </div>
        <CodeWindow filename="Une vente refusée" lang="http" copyText={REFUS}>{REFUS}</CodeWindow>
      </Container>

      <section className="border-t border-line bg-subtle py-14">
        <Container className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold">Vos applications sur la fiche de l&apos;entreprise</h2>
            <p className="mt-2 leading-relaxed text-muted">
              Une application mise en production apparaît sur la fiche BusinessBook de votre entreprise, avec son nom, son logo et son adresse.
            </p>
          </div>
          <ButtonLink href="/pricing" variant="secondary">Voir les tarifs</ButtonLink>
        </Container>
      </section>
    </>
  );
}
