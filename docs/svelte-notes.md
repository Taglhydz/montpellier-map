# Mémo Svelte 5 / SvelteKit

Notes prises en découvrant Svelte sur ce projet. Chaque section renvoie à un exemple réel du code
quand il existe.

## Un composant `.svelte`

Un fichier `.svelte` contient trois parties, toutes optionnelles :

```svelte
<script lang="ts">
	// logique du composant (TypeScript)
	let name = 'Montpellier';
</script>

<!-- balisage HTML, avec des expressions entre accolades -->
<h1>Bonjour {name}</h1>

<style>
	/* CSS limité à ce composant : ce h1 ne touche pas les autres h1 de l'app */
	h1 {
		color: teal;
	}
</style>
```

- Le CSS est **scopé** par défaut : Svelte ajoute une classe unique au moment de la compilation.
- Svelte est un **compilateur** : il n'y a pas de DOM virtuel comme dans React. Le composant est
  transformé en JavaScript qui met à jour directement le DOM.

Exemple : [src/routes/+page.svelte](../src/routes/+page.svelte).

## Les runes (Svelte 5)

Les runes sont des fonctions spéciales, préfixées par `$`, que le compilateur reconnaît. Elles
remplacent l'ancienne syntaxe de Svelte 4 (`export let`, `$:`). Le projet force le mode runes
(voir `vite.config.ts`).

### `$state` : une valeur réactive

```svelte
<script lang="ts">
	let count = $state(0);
</script>

<button onclick={() => count++}>Cliqué {count} fois</button>
```

Quand `count` change, seul le texte du bouton est mis à jour. Les objets et tableaux dans `$state`
sont réactifs en profondeur : `list.push(x)` déclenche bien une mise à jour.

### `$derived` : une valeur calculée

```ts
let count = $state(0);
let double = $derived(count * 2); // recalculé automatiquement quand count change
```

Pour un calcul sur plusieurs lignes : `$derived.by(() => { ... return valeur; })`.
Équivalent de `computed` en Vue ou de `useMemo` en React, sans liste de dépendances à écrire.

### `$props` : les propriétés reçues du parent

```svelte
<script lang="ts">
	type Props = { name: string; rating?: number };
	let { name, rating = 0 }: Props = $props();
</script>
```

On déstructure, avec des valeurs par défaut. Exemple réel : `src/routes/+layout.svelte` récupère
`children` (le contenu de la page) avec `$props()`.

### `$effect` : un effet de bord

```ts
$effect(() => {
	console.log('count vaut maintenant', count);
});
```

S'exécute après l'affichage, puis à chaque changement des valeurs lues dedans. À réserver aux cas
où l'on doit parler au monde extérieur (bibliothèque comme Leaflet, `localStorage`…). Pour
calculer une valeur, utiliser `$derived`, pas `$effect`.

## Snippets et `{@render}`

Un **snippet** est un morceau de balisage réutilisable qu'on peut passer à un composant, un peu
comme `children` en React. Le layout reçoit la page à afficher dans `children` et l'affiche avec
`{@render children()}`.

## Blocs de template

```svelte
{#if places.length === 0}
	<p>Aucun lieu pour l'instant.</p>
{:else}
	<ul>
		{#each places as place (place.id)}
			<li>{place.name}</li>
		{/each}
	</ul>
{/if}
```

La clé `(place.id)` dans `#each` aide Svelte à suivre chaque élément quand la liste change.

## SvelteKit

### Routage par fichiers

L'arborescence de `src/routes/` définit les URL :

| Fichier                                       | URL                                            |
| --------------------------------------------- | ---------------------------------------------- |
| `src/routes/+page.svelte`                     | `/`                                            |
| `src/routes/login/+page.svelte`               | `/login`                                       |
| `src/routes/places/[id=integer]/+page.svelte` | `/places/42` (voir « Paramètres d'URL typés ») |

Le préfixe `+` marque les fichiers spéciaux de SvelteKit. Les autres fichiers du dossier (comme
un test `page.svelte.spec.ts`) ne créent pas de route.

### Les fichiers `+`

| Fichier           | Rôle                                                                       |
| ----------------- | -------------------------------------------------------------------------- |
| `+page.svelte`    | Le composant de la page                                                    |
| `+layout.svelte`  | Enveloppe commune à toutes les pages du dossier et des sous-dossiers       |
| `+page.ts`        | Fonction `load` exécutée côté serveur **et** client                        |
| `+page.server.ts` | `load` et **form actions** exécutées uniquement sur le serveur (accès BDD) |
| `+server.ts`      | Point d'API (GET, POST…) qui renvoie du JSON, un fichier, etc.             |
| `+error.svelte`   | Page d'erreur                                                              |

### `load` : charger les données d'une page

```ts
// src/routes/places/[id]/+page.server.ts
export const load = async ({ params }) => {
	const place = await db.getPlace(params.id);
	return { place };
};
```

La page reçoit ces données avec `let { data } = $props();`. SvelteKit génère les types tout seul
(`import type { PageProps } from './$types'`).

### Form actions : envoyer un formulaire

Un `<form method="POST">` classique, traité par une fonction `actions` dans `+page.server.ts`.
Ça marche même sans JavaScript. Exemple réel : la connexion
([src/routes/login/+page.server.ts](../src/routes/login/+page.server.ts)).

```ts
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		// …
		if (!user) return fail(400, { username, message: 'Identifiant ou mot de passe incorrect.' });
		redirect(303, '/');
	}
};
```

- `fail(status, données)` renvoie une erreur **sans quitter la page**. La page reçoit ces données
  dans la prop `form` (`let { form }: PageProps = $props()`) et peut afficher `form.message` ou
  re-remplir le champ `username`.
- `redirect(303, '/')` redirige après un succès. Pas besoin de `throw` : depuis SvelteKit 2,
  `redirect()` et `error()` interrompent la fonction tout seuls.
- `use:enhance` (importé de `$app/forms`) améliore le formulaire quand JavaScript est là : envoi
  en arrière-plan, sans rechargement de page. On peut lui passer une fonction pour réagir avant
  et après l'envoi (ici, afficher « Connexion… » sur le bouton).
- SvelteKit refuse les formulaires envoyés depuis un autre site (vérification de l'en-tête
  `Origin`) : c'est une protection CSRF intégrée.

> `use:xxx` est une **action Svelte** : une fonction appelée avec l'élément HTML quand il est
> affiché. Rien à voir avec les form actions, malgré le nom.

### `+server.ts` : une route sans page

Un fichier `+server.ts` exporte des fonctions nommées comme les méthodes HTTP (`GET`, `POST`…).
Exemple : [src/routes/logout/+server.ts](../src/routes/logout/+server.ts) répond au
`<form method="POST" action="/logout">` du bouton « Se déconnecter ».

### Données communes à toutes les pages : `+layout.server.ts`

Le `load` de [src/routes/+layout.server.ts](../src/routes/+layout.server.ts) renvoie
`{ user }`. Ces données sont fusionnées avec celles de chaque page : toute page y accède par
`data.user`.

### Les types générés (`./$types`)

SvelteKit génère des types pour chaque route : `PageProps`, `PageServerLoad`, `Actions`,
`RequestHandler`, `LayoutServerLoad`… On les importe depuis `./$types`, et TypeScript sait
exactement ce que contient `data` ou `form`. Dans SvelteKit 3, les props d'une page sont
`data`, `form` et `params` : un test qui affiche une page doit fournir `params: {}`.

### Côté serveur uniquement

- `src/lib/server/` : tout ce qui est dedans ne peut **jamais** être importé côté client
  (SvelteKit refuse le build). C'est là qu'est la base de données
  ([src/lib/server/db/](../src/lib/server/db/)) et l'authentification
  ([src/lib/server/auth/](../src/lib/server/auth/)).
- `src/hooks.server.ts` : les « hooks » du serveur
  ([src/hooks.server.ts](../src/hooks.server.ts)).
  - `init` s'exécute **une fois**, au démarrage du serveur. On y applique les migrations.
  - `handle` s'exécute à **chaque requête**, avant la page. Il lit le cookie de session, retrouve
    l'utilisateur et le range dans `event.locals.user`. Sans utilisateur, il redirige vers
    `/login` (sauf pour les pages publiques).

### `locals` : des données attachées à la requête

`event.locals` est un objet propre à chaque requête, rempli par `handle` et lisible ensuite dans
tous les `load`, actions et `+server.ts` (`({ locals }) => locals.user`). Son type se déclare dans
[src/app.d.ts](../src/app.d.ts), interface `App.Locals`.

### Variables d'environnement (SvelteKit 3)

Elles sont déclarées dans [src/env.ts](../src/env.ts) avec `defineEnvVars` : description, valeur
par défaut, validation. Si une variable est invalide, le serveur refuse de démarrer, ce qui évite
de découvrir l'erreur plus tard.

```ts
import { DATABASE_PATH } from '$app/env/private'; // serveur uniquement
```

Une variable marquée `public: true` s'importe depuis `$app/env/public` et peut aller dans le
navigateur. En local, les valeurs viennent du fichier `.env` (copie de `.env.example`).

> Dans les tutos SvelteKit 2, on voit `$env/dynamic/private` et `$app/environment` : ces modules
> s'appellent maintenant `$app/env/private` et `$app/env`.

### `building`

`import { building } from '$app/env'` vaut `true` pendant `npm run build` : SvelteKit lance une
partie de l'app pour l'analyser. On s'en sert pour ne pas toucher à la base pendant le build.

### Alias d'import

`#lib/...` pointe vers `src/lib/...` (défini dans `package.json`, champ `imports`). Exemple :
`import { ZONE_CENTER } from '#lib/zone.ts';` (l'extension est obligatoire)

## Formulaires et routes des lieux

Exemples réels : [src/routes/places/](../src/routes/places/) et
[src/lib/components/PlaceForm.svelte](../src/lib/components/PlaceForm.svelte).

### Paramètres d'URL typés : `[id=integer]` (SvelteKit 3)

Le dossier `src/routes/places/[id=integer]/` répond à `/places/42`. Le `=integer` renvoie au
« matcher » déclaré dans [src/params.js](../src/params.js) avec `defineParams` : il refuse tout ce
qui n'est pas un entier positif (`/places/abc` donne une 404 sans exécuter le moindre code) et
**convertit** la valeur, donc `params.id` est directement un `number` dans `load` et les actions.

> Ce fichier est en JavaScript (types en JSDoc) : SvelteKit le charge avec Node pendant le build,
> et Node ne lit le TypeScript tout seul qu'à partir de la version 22.18.

### `resolve()` : des liens vérifiés par TypeScript

```svelte
<a href={resolve('/places/[id=integer]/edit', { id: place.id })}>Modifier</a>
```

`resolve` (de `$app/paths`) construit l'URL à partir de l'**identifiant de la route** : une faute
de frappe dans le chemin ou un paramètre oublié devient une erreur de type. La règle ESLint
`svelte/no-navigation-without-resolve` l'impose pour tous les liens internes.

### Plusieurs actions sur une page

`+page.server.ts` peut exporter des actions nommées (`delete: …`), appelées avec
`<form method="POST" action="?/delete">`. Dans `use:enhance`, la fonction reçoit `cancel` : on
s'en sert pour demander confirmation avant la suppression.

### `$bindable` : une prop modifiable par l'enfant

Le sélecteur d'emplacement déclare `position = $bindable(null)`. Le parent écrit
`<LocationPicker bind:position />` : quand l'enfant change `position` (clic sur la carte,
recherche…), la variable du parent change aussi. Sans `$bindable`, une prop est en lecture seule.

### Un `$derived` que l'on peut écraser

```ts
let shown = $derived({ ...errors }); // recalculé quand le serveur renvoie de nouvelles erreurs
function clearError(field) {
	shown = { ...shown, [field]: undefined }; // …mais modifiable localement (Svelte ≥ 5.25)
}
```

C'est ce qui fait disparaître le message d'erreur d'un champ dès qu'on le corrige.

### Garder la saisie après une erreur

Quand l'action renvoie `fail(400, { errors, values })`, `use:enhance` appelle `update()`, qui
vide le formulaire par défaut. `update({ reset: false })` garde ce que l'utilisateur a tapé.
Sans JavaScript, la page est rechargée et `values` sert à re-remplir les champs.

### Labels et erreurs accessibles

Le message d'erreur est **à côté** du `<label>`, pas dedans (sinon il fait partie du nom du champ
lu par les lecteurs d'écran), et relié au champ par `aria-describedby`. Les tests cherchent les
champs comme un utilisateur : `page.getByRole('textbox', { name: 'Nom' })`.

### La page d'erreur : `+error.svelte`

[src/routes/+error.svelte](../src/routes/+error.svelte) s'affiche quand un `load` appelle
`error(404, '…')` ou quand aucune route ne correspond. Elle lit le statut et le message dans
`page` (de `$app/state`, l'équivalent réactif de l'ancien store `$page`).

### Appeler une API externe depuis le navigateur

La recherche d'adresse ([src/lib/geocoding.ts](../src/lib/geocoding.ts)) interroge directement la
Géoplateforme de l'IGN. Deux réflexes dans
[LocationPicker.svelte](../src/lib/components/LocationPicker.svelte) :

- **attendre** 300 ms après la dernière frappe avant de chercher (un `setTimeout` dans un
  `$effect`, annulé par la fonction de nettoyage si on tape à nouveau) ;
- **annuler** la requête précédente avec un `AbortController`, pour qu'une réponse lente
  n'écrase pas une plus récente.

## Visites, notes et photos

Exemples réels : [VisitForm.svelte](../src/lib/components/VisitForm.svelte),
[StarRating.svelte](../src/lib/components/StarRating.svelte),
[PhotoViewer.svelte](../src/lib/components/PhotoViewer.svelte).

### Envoyer des fichiers avec un formulaire

`<form method="POST" enctype="multipart/form-data">` + `<input type="file" name="photos" multiple
accept="image/*">`. Côté serveur, `formData.getAll('photos')` donne des objets `File`. Sur un
téléphone, `accept="image/*"` propose l'appareil photo ou la galerie, et l'iPhone convertit ses
photos HEIC en JPEG.

> En production, `adapter-node` refuse les requêtes de plus de 512 Ko : `BODY_SIZE_LIMIT=100M`
> dans `.env` (voir `.env.example`). Le serveur de dev n'a pas cette limite.

### Une note accessible : des boutons radio déguisés en étoiles

La notation utilise 10 `<input type="radio">` (un par demi-étoile), cachés visuellement mais pas
pour les lecteurs d'écran, et un `<label>` par demi-étoile qui dessine la moitié d'une étoile en
SVG. Avantages : les flèches du clavier changent la note, chaque valeur est annoncée (« 3,5 sur
5 »), et le formulaire envoie la note même sans JavaScript.

`$props.id()` donne un identifiant unique par composant affiché : utile pour relier les `for` des
labels aux `id` des inputs sans collision si le composant apparaît deux fois.

### Aperçus des photos et nettoyage

`URL.createObjectURL(file)` crée une URL temporaire pour afficher une photo choisie avant
l'envoi. Elle occupe de la mémoire tant qu'on ne la libère pas : un `$effect` dont la fonction de
nettoyage appelle `URL.revokeObjectURL` s'en charge à chaque nouvelle sélection.

### La visionneuse : `<dialog>`

`dialog.showModal()` ouvre une fenêtre modale native : le navigateur gère le fond, la touche
Échap et garde le focus à l'intérieur. La prop `index` est `$bindable` : la page l'ouvre en
choisissant une photo, la visionneuse la remet à `null` en se fermant.

### Des routes serveur qui renvoient des fichiers

[src/routes/photos/[id=integer]/[size=photoSize]/+server.ts](../src/routes/photos/[id=integer]/[size=photoSize]/+server.ts)
lit le fichier WebP et le renvoie dans une `Response`. Contrairement au dossier `static/`, cette
route passe par `hooks.server.ts` : les photos ne sont visibles qu'une fois connecté.

## Filtres dans l'URL

Exemples réels : [src/lib/filters.ts](../src/lib/filters.ts),
[FilterBar.svelte](../src/lib/components/FilterBar.svelte), [src/routes/+page.server.ts](../src/routes/+page.server.ts).

### L'URL comme source de vérité

Les filtres ne sont pas dans un `$state` : ils sont dans l'URL (`/?q=plage&statut=a-visiter`).
Le `load` du serveur lit `url.searchParams`, filtre, et renvoie les lieux. SvelteKit relance ce
`load` à chaque changement de l'URL. Résultat : une vue filtrée se met en favori, se partage, le
bouton « Retour » fonctionne, et tout marche sans JavaScript (un `<form method="GET">` classique).

### Naviguer sans recharger : `goto`

Avec JavaScript, le formulaire n'est pas envoyé « à l'ancienne » : on reconstruit l'URL et on
appelle `goto('?…', { replace: true, reset: false })` (de `$app/navigation`).

- `replace: true` remplace l'entrée de l'historique au lieu d'en ajouter une par lettre tapée ;
- `reset: false` garde la position de défilement et le focus : le curseur reste dans le champ de
  recherche pendant que la carte se met à jour.

> SvelteKit 2 utilisait `replaceState`, `keepFocus` et `noScroll` ; SvelteKit 3 les remplace par
> `replace` et `reset`.

### Des champs cachés mais envoyés

Le panneau des filtres est masqué avec l'attribut `hidden`, pas retiré avec un `{#if}` : un champ
masqué fait toujours partie du formulaire, donc chercher un texte garde les cases cochées. Un
`{#if}` aurait supprimé les champs du DOM, et leurs valeurs avec.

### `page` de `$app/state`

L'en-tête lit `page.url.search` pour que les liens « Carte » et « Liste » gardent les filtres.
`page` est réactif : quand l'URL change, les liens se mettent à jour.

### Brancher un plugin Leaflet « à l'ancienne »

Le regroupement des marqueurs (`leaflet.markercluster` 1.5) est un script qui s'accroche à la
variable globale `L`. On expose donc Leaflet (`globalThis.L = L`) avant de l'importer
dynamiquement ([src/lib/map/leaflet.ts](../src/lib/map/leaflet.ts)).

## Intégrer une bibliothèque JS : la carte Leaflet

Exemple réel : [src/lib/components/PlacesMap.svelte](../src/lib/components/PlacesMap.svelte).

### `onMount` et l'import dynamique

SvelteKit affiche d'abord chaque page **sur le serveur** (SSR), où `window` et `document`
n'existent pas. Leaflet les utilise dès qu'on l'importe : un `import L from 'leaflet'` en haut du
fichier ferait planter le rendu serveur.

```ts
onMount(() => {
	// onMount ne s'exécute que dans le navigateur, après l'affichage du composant.
	void import('leaflet').then(({ default: leaflet }) => {
		map = leaflet.map(container);
	});
	return () => map?.remove(); // la fonction renvoyée est appelée à la destruction
});
```

`import('leaflet')` (avec parenthèses) est un **import dynamique** : le fichier est chargé à ce
moment-là, et Vite en fait un morceau séparé du bundle, téléchargé seulement sur la page carte.
Les `import type { … } from 'leaflet'` en haut restent possibles : les types disparaissent à la
compilation.

### `bind:this` : récupérer l'élément HTML

```svelte
<div class="map" bind:this={container}></div>
```

`container` contient l'élément `<div>` réel une fois le composant affiché : c'est lui qu'on donne
à Leaflet.

### `$effect` pour synchroniser une bibliothèque avec l'état Svelte

Le `$effect` qui dessine les marqueurs lit `places`, `L` et `map` : il se relance tout seul quand
l'un d'eux change (les lieux reçus, ou Leaflet qui finit de se charger). C'est le bon usage de
`$effect` : faire parler Svelte au monde extérieur. Une fonction renvoyée par un `$effect` sert de
nettoyage (ici : annuler le minuteur du message « hors zone » s'il est remplacé).

### `:global()` : styler des éléments créés hors de Svelte

Les marqueurs et les popups sont créés par Leaflet, pas par Svelte : le CSS scopé du composant ne
les atteint pas. `.map :global(.pin) { … }` veut dire « les `.pin` à l'intérieur de **mon**
`.map` », sans fuir vers le reste de l'app.

### CSS global de l'app

[src/app.css](../src/app.css) (couleurs en variables CSS, `box-sizing`, hauteur de page) est
importé une fois dans `+layout.svelte` avec `import '../app.css'`.

### Tester un composant qui a besoin d'une taille

Leaflet calcule tout à partir de la taille de son conteneur. Dans un test, on affiche donc le
composant dans une boîte de 400 × 600 px : `render(PlacesMap, { target, props })`. Les tuiles sont
remplacées par une image vide, et `navigator.geolocation` par une fausse position (`vi.spyOn`).

## PWA et service worker

- Le **manifeste** ([static/manifest.webmanifest](../static/manifest.webmanifest)) donne le nom,
  les icônes et les couleurs de l'app installée. `display: standalone` l'ouvre sans barre
  d'adresse. iOS en ignore une partie, d'où les balises `apple-*` dans
  [src/app.html](../src/app.html).
- Le **service worker** ([src/service-worker/index.ts](../src/service-worker/index.ts)) est un
  script qui tourne à part de la page, même quand elle est fermée, et qui intercepte ses
  requêtes. SvelteKit l'enregistre tout seul s'il existe un dossier `src/service-worker/`.
- Il reçoit trois événements : `install` (on remplit le cache), `activate` (on supprime les
  anciens caches) et `fetch` (on décide, pour chaque requête, cache ou réseau).
- SvelteKit 3 fournit la liste des fichiers à mettre en cache via `$app/manifest`
  (`immutable` : le JS/CSS du build ; `assets` : le dossier `static/`), `version` via `$app/env`,
  et `self` déjà typé via `$app/service-worker`. Le service worker a son propre `tsconfig.json`,
  car il ne s'exécute pas dans une page (pas de `document`, pas de `window`).
- `%sveltekit.assets%` dans `app.html` est remplacé par le chemin du dossier `static/`.

### Les stratégies de cache

| Requête                             | Stratégie                                  | Pourquoi                                                 |
| ----------------------------------- | ------------------------------------------ | -------------------------------------------------------- |
| Code de l'app, icônes               | Cache d'abord, rempli à l'installation     | Ne change jamais au sein d'une version.                  |
| Pages et `__data.json`              | Réseau d'abord, dernière copie en secours  | Données toujours fraîches, mais consultables hors ligne. |
| Photos                              | Cache d'abord (300 au plus)                | Une photo ne change jamais.                              |
| Formulaires (POST), tuiles de carte | Rien : le navigateur fait comme d'habitude | Pas de sens hors ligne / pas notre serveur.              |

Quand SvelteKit navigue côté client, il ne télécharge pas la page HTML mais ses données :
`/places/3/__data.json`. Les deux sont mises en cache, sinon la navigation hors ligne échouerait.
Les décisions sont des fonctions pures dans [src/lib/offline.ts](../src/lib/offline.ts), testées
sans navigateur.

**Vie privée** : dès que la page de connexion apparaît (déconnexion, session expirée), le service
worker efface les copies des pages et des photos.

## Tests

- `*.spec.ts` : tests lancés dans Node (logique pure). Exemple :
  [src/lib/zone.spec.ts](../src/lib/zone.spec.ts).
- `*.svelte.spec.ts` : tests de composants lancés dans un vrai navigateur Chromium (Vitest +
  Playwright). Exemple : [src/routes/page.svelte.spec.ts](../src/routes/page.svelte.spec.ts).

- `e2e/*.test.ts` : tests de **bout en bout** avec Playwright. Ils lancent le vrai build
  (`node build`) sur une base créée pour l'occasion et pilotent un navigateur comme un utilisateur
  (`npm run test:e2e`). Les services externes (adresses, tuiles de carte) sont remplacés par
  `page.route()` : les tests ne dépendent pas d'Internet.
- Chaque écran passe aussi par **axe** (`@axe-core/playwright`), qui signale les défauts
  d'accessibilité détectables automatiquement (contraste, champs sans étiquette…). Il en a trouvé
  trois dans l'app, tous corrigés.

## Base de données (Drizzle ORM)

Pas spécifique à Svelte, mais utilisé partout côté serveur.

- Le schéma est écrit en TypeScript dans
  [src/lib/server/db/schema.ts](../src/lib/server/db/schema.ts) : une table = un
  `sqliteTable(...)`. Les types en découlent (`typeof places.$inferSelect`).
- `npm run db:generate` compare le schéma à la dernière migration et écrit le SQL du changement
  dans `drizzle/`. On relit ce SQL, puis on le commite.
- Les migrations sont appliquées automatiquement au démarrage du serveur (hook `init`).
  `npm run db:migrate` permet de le faire à la main.
- Les requêtes ressemblent à du SQL typé :

```ts
const visitsOfPlace = db.select().from(visits).where(eq(visits.placeId, 42)).all();
```

- Les tests utilisent une base en mémoire (`createDb(':memory:')`) : rapide, et repartie de zéro
  à chaque test ([schema.spec.ts](../src/lib/server/db/schema.spec.ts)).
