# Lot E : la console rejoint Business Book

Branche `dev-frontend-business-core`, à déployer avec `dev-frontend-business-book` et `dev-backend-business-core`.

La console était un site à part, avec sa propre connexion et sa propre apparence. C'est maintenant une partie de Business Book. Le programme reste séparé (Next 15 et React 19 ici, Next 14 et React 18 là-bas) : le site lui transmet tout ce qui commence par `/developpeur`.

```
navigateur ──► Business Book (3000) ──► /developpeur/…          console (3001)
                                        /developpeur/moteur/v1   ──► Business Core (8081)
```

## Une seule connexion

- La session est celle du site : le cookie `bb_access_token`. La page de connexion de la console est supprimée ; `/developpeur/login` renvoie à celle du site, qui ramène à la page demandée.
- Se déconnecter d'un côté déconnecte de l'autre. Si le compte change dans un autre onglet, la page se recharge.
- Le compte développeur se crée à la première visite. Il reste à dire pour quelle entreprise on développe : une que l'on possède déjà dans Business Book, ou une nouvelle. Le nom en haut du menu permet d'en changer.
- Le droit d'administrer vient du moteur (`admin` dans `GET /v1/auth/me`). La page `/developpeur/admin` s'ouvre depuis l'administration du site, « Développeurs et forfaits ».

Quand quelque chose manque, l'écran dit quoi : compte bloqué, moteur qui ne répond pas (la session reste ouverte), session terminée.

## Une activité Business Book est une application comme une autre

Quand un commerçant ouvre la vente en ligne, le moteur crée une application. Elle apparaît dans sa console, avec ses opérations, ses règles et ses traces.

## Une même apparence

Les couleurs sont des variables dans `app/globals.css`, avec leurs valeurs claires et sombres ; les écrans les appellent par leur nom, et seules celles des graphiques sont fixes. Le thème suit le choix fait sur le site. La police Inter est dans `app/fonts` : plus rien n'est demandé à Google.

## Ce qui était faux et ne l'est plus

- Règles, opérations, acteurs, transactions et traces d'une application étaient en erreur, sans que l'écran le dise. Une liste qui n'a pas pu être lue l'annonce désormais au lieu de paraître vide.
- Les opérations d'un type métier disparaissaient au rechargement : elles sont relues dans le moteur.
- Un rôle tout juste déclaré n'était pas proposé pour une opération.
- Une opération déclarée sans rôle ne pouvait être lancée par personne.
- Après avoir créé son entreprise, on revenait à l'écran de choix.
- L'écran d'une nouvelle clé annonçait qu'elle ne serait plus jamais montrée, ce qui est faux.
- Un forfait sans prix s'affichait « Gratuit ».
- Le trafic de l'administration répondait par une erreur, et le bouton « Gérer » d'un développeur sortait de l'écran.
- L'aide affirmait qu'une partie des adresses n'existait que sous `/v1/businesses`, et ne disait pas comment désigner la personne qui agit (`X-BC-On-Behalf-Of`).

## Limites

- Les textes sont en français seulement ; le reste du site est aussi en anglais.
- Rattacher un opérateur dépend du kernel, qui refuse aujourd'hui de créer les rôles techniques. Le détail est dans la documentation du moteur, `docs/architecture/plateforme-business-book.md`.
- **À faire avant une mise en ligne : mettre à jour Next et React.** Les versions du projet (15.1.6 et 19.0.0) ont une faille critique connue, CVE-2025-55182, corrigée à partir de Next 15.1.9 et React 19.0.1.
