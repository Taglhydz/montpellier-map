# Montpellier Map

[![CI](https://github.com/Tolhaz/montpellier-map/actions/workflows/ci.yml/badge.svg)](https://github.com/Tolhaz/montpellier-map/actions/workflows/ci.yml)

Une application mobile (PWA) privée pour deux personnes, pour garder une trace des lieux qu'on
découvre à Montpellier et alentours : où ils sont, quand on y est allés, ce qu'on en a pensé,
avec les photos, et ceux qu'il nous reste à voir.

Elle s'installe sur iPhone et Android depuis le navigateur, sans passer par les stores, et reste
consultable sans réseau.

| Carte                                        | Liste et filtres                                     | Fiche d'un lieu                                     | Nouvelle visite                                     |
| -------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------- |
| ![Carte des lieux](docs/screenshots/map.png) | ![Filtres de la liste](docs/screenshots/filters.png) | ![Fiche du Musée Fabre](docs/screenshots/place.png) | ![Formulaire de visite](docs/screenshots/visit.png) |

## Fonctionnalités

- **Carte** OpenStreetMap limitée à la Métropole de Montpellier et à Palavas-les-Flots, un marqueur
  par lieu (couleur et emoji de la catégorie, plein si visité), regroupés quand on dézoome, bouton
  « me localiser ».
- **Ajouter un lieu** de trois façons : en cherchant une adresse ou un lieu par son nom (« musée
  fabre » remplit aussi le nom), en touchant la carte, ou avec « je suis ici ». L'adresse est
  retrouvée automatiquement.
- **Visites** datées avec une note de 0,5 à 5 étoiles, un commentaire et des photos. La date est
  reprise des photos ; la note moyenne s'affiche sur la fiche.
- **Photos** prises avec le téléphone ou choisies dans la galerie, redressées, réduites, sans
  position GPS, avec une visionneuse plein écran.
- **Recherche et filtres** (catégorie, à visiter / visité, note), vue liste triable ; les filtres
  vivent dans l'URL : une vue filtrée se garde en favori.
- **Hors ligne** : les pages déjà vues restent consultables sans réseau ; rien de privé ne reste
  sur le téléphone après une déconnexion.
- **Comptes** personnels, sans inscription publique ; tout est privé, photos comprises.

## Stack

| Domaine     | Choix                                                                               |
| ----------- | ----------------------------------------------------------------------------------- |
| Application | **SvelteKit 3** (Svelte 5, runes) + TypeScript, rendu serveur, `adapter-node`       |
| Données     | **SQLite** + **Drizzle ORM** (migrations SQL versionnées), validation **zod**       |
| Carte       | **Leaflet** + OpenStreetMap, `leaflet.markercluster`                                |
| Adresses    | Géocodage de la **Géoplateforme IGN** (Base Adresse Nationale + lieux nommés)       |
| Photos      | **sharp** (WebP 400 / 1600 px), **exifr** (date de prise de vue)                    |
| Sécurité    | Argon2id, sessions en base, protection CSRF de SvelteKit, accès privé **Tailscale** |
| Tests       | **Vitest** (Node + navigateur), **Playwright**, **axe** (accessibilité)             |
| Livraison   | **Docker**, **GitHub Actions**, image sur **GHCR**, mise à jour automatique         |

## Architecture

```mermaid
flowchart LR
    subgraph Phone["Téléphone (PWA)"]
        UI["Pages Svelte"]
        SW["Service worker<br/>cache hors ligne"]
    end
    subgraph Server["Serveur Ubuntu"]
        TS["tailscale serve<br/>HTTPS"]
        subgraph Docker["Conteneur Docker"]
            Kit["SvelteKit (Node)<br/>hooks · load · actions"]
            DB[("SQLite<br/>Drizzle")]
            Files[("Photos WebP")]
        end
        Cron["cron : sauvegarde<br/>+ mise à jour"]
    end
    IGN["Géoplateforme IGN<br/>(adresses)"]
    OSM["OpenStreetMap<br/>(tuiles)"]
    GH["GitHub Actions → GHCR"]

    UI <--> SW
    SW <-->|"réseau privé Tailscale"| TS
    TS --> Kit
    Kit --> DB
    Kit --> Files
    UI -->|"recherche d'adresse"| IGN
    UI -->|"fond de carte"| OSM
    GH -->|"nouvelle image"| Cron
    Cron --> Docker
```

- Le **rendu se fait sur le serveur** : chaque page reçoit ses données d'une fonction `load`, les
  formulaires passent par des _form actions_ et fonctionnent même sans JavaScript.
- `hooks.server.ts` vérifie la session à **chaque requête** : tout est privé sauf `/login`.
- La logique métier est dans des **fonctions pures ou des modules serveur testés à part**
  (`src/lib/server/`, `src/lib/filters.ts`, `src/lib/offline.ts`…) ; les routes ne font que les
  appeler.

## Choix techniques

Quelques décisions et leur raison (la liste complète est tenue dans le suivi du projet) :

- **PWA plutôt qu'app native** : sans Mac, pas d'app iOS ; une PWA s'installe sur les deux
  téléphones sans store.
- **SQLite** : deux utilisateurs, un seul fichier facile à sauvegarder (copie à chaud avec l'API
  de sauvegarde de SQLite).
- **Sessions maison** plutôt qu'une bibliothèque : jeton aléatoire dans un cookie `HttpOnly`, seule
  son empreinte SHA-256 est en base ; limite de tentatives par identifiant.
- **Filtres dans l'URL**, filtrés côté serveur : favoris, bouton Retour et fonctionnement sans JS.
- **Service worker écrit à la main** plutôt qu'un plugin : on sait exactement ce qui est mis en
  cache, et les données privées sont effacées à la déconnexion.
- **Note stockée en demi-étoiles entières (1 à 10)** et saisie avec 10 boutons radio : accessible
  au clavier et aux lecteurs d'écran.
- **Pas d'exposition sur Internet** : l'app n'écoute que sur `127.0.0.1` ; Tailscale fournit le
  HTTPS et l'accès des deux téléphones.
- **Mise à jour par cron** plutôt que Watchtower (archivé fin 2025, et qui demande l'accès au
  socket Docker).

## Qualité

- **TypeScript strict** partout, liens internes typés (`resolve()`), paramètres d'URL validés.
- **Plus de 200 tests Vitest** : logique, base de données (SQLite en mémoire), traitement des photos,
  composants dans un vrai Chromium.
- **Tests de bout en bout Playwright** sur le build de production : connexion, ajout d'un lieu,
  visite avec photo, filtres, suppression ; services externes simulés.
- **Accessibilité** vérifiée par axe (WCAG 2.1 AA) sur chaque écran, dans la CI.
- **CI** à chaque push : lint, types, tests, build, tests de bout en bout ; l'image Docker n'est
  publiée que si tout est vert. Dependabot pour les mises à jour.

## Structure

```
src/
├── routes/              pages et routes serveur (+page.svelte, +page.server.ts, +server.ts)
├── lib/
│   ├── components/      composants Svelte (carte, formulaires, notation, visionneuse…)
│   ├── server/          base de données, authentification, photos, validation
│   ├── map/             configuration et aides Leaflet
│   └── *.ts             logique partagée et testée (filtres, géocodage, hors ligne…)
├── service-worker/      cache et mode hors ligne
├── hooks.server.ts      session et protection des pages
└── env.ts, params.js    variables d'environnement et paramètres d'URL (SvelteKit 3)
drizzle/                 migrations SQL
e2e/                     tests Playwright
scripts/, deploy/        création de compte, sauvegarde, mise à jour du serveur
docs/                    déploiement, test sur téléphone, mémo Svelte
```

## Lancer le projet en local

Prérequis : Node.js 22.17 ou plus récent.

```sh
npm install
npx playwright install chromium   # une seule fois, pour les tests dans le navigateur
npm run user:create               # crée un compte (identifiant, nom, mot de passe)
npm run dev                       # http://localhost:5173
```

| Commande              | Rôle                                                                               |
| --------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`         | Serveur de développement avec rechargement à chaud                                 |
| `npm run build`       | Build de production (serveur Node dans `build/`)                                   |
| `npm start`           | Lance le build de production (lit `.env`)                                          |
| `npm run check`       | Vérification des types (TypeScript + Svelte)                                       |
| `npm run lint`        | Vérifie le formatage (Prettier) et le code (ESLint)                                |
| `npm run format`      | Formate tout le code avec Prettier                                                 |
| `npm test`            | Tests Vitest (Node + navigateur)                                                   |
| `npm run test:e2e`    | Tests de bout en bout + accessibilité (Playwright, axe) sur le build de production |
| `npm run user:create` | Crée un compte (il n'y a pas d'inscription publique)                               |
| `npm run db:generate` | Génère une migration SQL après une modification du schéma                          |
| `npm run db:studio`   | Explore la base dans le navigateur (Drizzle Studio)                                |
| `npm run db:backup`   | Copie cohérente de la base                                                         |
| `npm run icons`       | Régénère les icônes PNG depuis `static/icon.svg`                                   |

La configuration (chemins de la base et des photos, taille des envois, adresse publique) se fait
dans `.env` : voir [`.env.example`](.env.example).

## Documentation

- [Déployer sur le serveur](docs/deploiement.md) : Docker, Tailscale, sauvegardes, mises à jour
- [Tester sur un téléphone](docs/tester-sur-telephone.md) depuis le PC de développement
- [Mémo Svelte 5 / SvelteKit 3](docs/svelte-notes.md) : les notions utilisées dans le projet,
  avec des renvois vers le code

## Licence

[MIT](LICENSE)
