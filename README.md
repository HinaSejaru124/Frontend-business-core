# Espace développeur de Business Book

Le site où un développeur déclare son métier, crée ses applications, obtient ses clés API et suit sa consommation, et où l'administration suit les développeurs, les forfaits et le trafic. Il parle au moteur, [Business Core](../backend).

Il n'a pas d'adresse à lui : Business Book le sert sous **`/developpeur`**, avec la même connexion, la même apparence et le même thème clair ou sombre. Voir [docs/01-dans-business-book.md](docs/01-dans-business-book.md).

## Lancer

Next.js 15, React 19, TypeScript, Tailwind CSS.

```bash
npm ci
cp .env.local.example .env.local
npm run dev -- -p 3001 -H 127.0.0.1
```

Puis ouvrir `/developpeur` **sur le site Business Book** (http://localhost:3000/developpeur). Ouvert directement sur le port 3001, l'accueil et la documentation s'affichent, mais la connexion appartient au site.

| Variable | Sert à |
|---|---|
| `BC_API_URL` | adresse du moteur vue depuis ce serveur, `http://127.0.0.1:8081` par défaut |
| `NEXT_PUBLIC_API_BASE_URL` | adresse publique de l'API, montrée dans les exemples de code |

Les deux sont lues à la construction : les changer demande `npm run build`.

## Où est quoi

| Dossier | Contenu |
|---|---|
| `app/page.tsx`, `app/docs`, `app/pricing`, `app/legal` | pages publiques |
| `app/console` | espace du développeur |
| `app/admin` | administration du moteur |
| `components/Espace.tsx` | cadre commun aux deux espaces : menu, session, messages plein écran |
| `lib/api.ts` | tous les appels au moteur, et leurs types |
| `lib/session.ts`, `lib/auth-context.tsx` | session partagée avec Business Book |

## Vérifier

`npx tsc --noEmit` et `npm run build` ici. Les parcours dans un navigateur sont dans le dépôt du site : `e2e/developer.spec.ts`.
