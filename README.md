# Montpellier Map

[![CI](https://github.com/Tolhaz/montpellier-map/actions/workflows/ci.yml/badge.svg)](https://github.com/Tolhaz/montpellier-map/actions/workflows/ci.yml)

Application web progressive (PWA) pour garder une trace des lieux qu'on découvre à Montpellier et
dans ses environs : position sur une carte, adresse, catégorie, photos, visites datées avec note et
commentaire, et une liste d'endroits à visiter.

> 🚧 Projet en cours de développement.

## Fonctionnalités prévues

- Carte interactive limitée à la Métropole de Montpellier et à Palavas-les-Flots
- Ajout d'un lieu par recherche d'adresse, par un point posé sur la carte, ou à sa position actuelle
- Catégories (resto, bar, parc, plage…) et filtres
- Plusieurs visites par lieu, avec date, note de 0,5 à 5 étoiles, commentaire et photos
- Statut « à visiter » / « visité »
- Un compte par utilisateur
- Installable sur iPhone et Android, sans passer par les stores

## Stack

- **SvelteKit** (Svelte 5) + TypeScript
- **SQLite** + Drizzle ORM
- **Leaflet** + OpenStreetMap ; adresses et lieux nommés via le géocodage de la **Géoplateforme IGN** (Base Adresse Nationale)
- **sharp** pour le traitement des photos
- **Docker**, **GitHub Actions**, image publiée sur GHCR
- Hébergement auto-géré, accès privé via **Tailscale**

## Lancer le projet en local

Prérequis : Node.js 22 ou plus récent.

```sh
npm install
npx playwright install chromium   # une seule fois, pour les tests de composants
npm run dev                       # http://localhost:5173
```

| Commande            | Rôle                                                                               |
| ------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`       | Serveur de développement avec rechargement à chaud                                 |
| `npm run build`     | Build de production (serveur Node dans `build/`)                                   |
| `npm run preview`   | Sert le build de production en local                                               |
| `npm start`         | Lance le build de production (lit `.env`)                                          |
| `npm run icons`     | Régénère les icônes PNG depuis `static/icon.svg`                                   |
| `npm run check`     | Vérification des types (TypeScript + Svelte)                                       |
| `npm run lint`      | Vérifie le formatage (Prettier) et le code (ESLint)                                |
| `npm run format`    | Formate tout le code avec Prettier                                                 |
| `npm test`          | Lance les tests une fois (Vitest, Node + navigateur)                               |
| `npm run test:unit` | Lance les tests en mode surveillance                                               |
| `npm run test:e2e`  | Tests de bout en bout + accessibilité (Playwright, axe) sur le build de production |

### Base de données

SQLite, via Drizzle ORM. Le fichier est créé au premier démarrage, et les migrations s'appliquent
toutes seules au lancement du serveur. Les chemins se règlent dans `.env` (voir
[`.env.example`](.env.example)) ; sans `.env`, la base est dans `data/montpellier-map.db`.

| Commande              | Rôle                                                          |
| --------------------- | ------------------------------------------------------------- |
| `npm run db:generate` | Génère une migration SQL après une modification du schéma     |
| `npm run db:migrate`  | Applique les migrations à la main                             |
| `npm run db:studio`   | Ouvre Drizzle Studio pour explorer la base dans le navigateur |

### Comptes

Il n'y a pas d'inscription publique : toutes les pages demandent d'être connecté, et les comptes
se créent en ligne de commande.

```sh
npm run user:create   # demande l'identifiant, le nom affiché et le mot de passe (masqué)
```

Les mots de passe sont hachés avec Argon2id. La session est un jeton aléatoire stocké dans un
cookie `HttpOnly` ; la base n'en garde que l'empreinte SHA-256. Après 5 échecs de connexion en
15 minutes, un identifiant est bloqué temporairement.

### Photos

Les photos envoyées sont retournées dans le bon sens, réduites en deux versions WebP (400 et
1600 px) et débarrassées de leurs métadonnées (position GPS, modèle du téléphone). Elles sont
stockées dans `UPLOAD_DIR` et ne sont servies qu'aux utilisateurs connectés. En production,
`BODY_SIZE_LIMIT` doit autoriser des envois de plusieurs photos (voir `.env.example`).

### Tester sur un téléphone

L'app est une PWA : elle s'installe sur l'écran d'accueil depuis le navigateur. La marche à
suivre, avec Tailscale pour le HTTPS, est dans
[docs/tester-sur-telephone.md](docs/tester-sur-telephone.md).

Le mémo Svelte du projet est dans [docs/svelte-notes.md](docs/svelte-notes.md).

## Déploiement

Une image Docker (Node 24, utilisateur non root, `healthcheck`) avec un `docker-compose.yml` :
la base et les photos vivent dans `./data`, l'app n'écoute que sur `127.0.0.1` et Tailscale
fournit l'accès HTTPS privé. Sauvegardes quotidiennes avec rotation. Tout est détaillé dans
[docs/deploiement.md](docs/deploiement.md).

## Intégration continue

À chaque push et pull request, [GitHub Actions](.github/workflows/ci.yml) lance le lint (Prettier,
ESLint), la vérification des types, les tests (Vitest, dont les tests de composants dans
Chromium), le build, puis les tests de bout en bout Playwright avec un contrôle d'accessibilité
axe (WCAG 2.1 AA) sur chaque écran. Sur `main`, une image Docker est ensuite publiée sur
`ghcr.io/tolhaz/montpellier-map`, que le serveur installe tout seul. Dependabot propose les
mises à jour des dépendances.

## Licence

[MIT](LICENSE)
