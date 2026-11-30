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

| Fichier                               | URL          |
| ------------------------------------- | ------------ |
| `src/routes/+page.svelte`             | `/`          |
| `src/routes/login/+page.svelte`       | `/login`     |
| `src/routes/places/[id]/+page.svelte` | `/places/42` |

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
Ça marche même sans JavaScript, et `use:enhance` l'améliore (pas de rechargement de page).

### Côté serveur uniquement

- `src/lib/server/` : tout ce qui est dedans ne peut **jamais** être importé côté client
  (SvelteKit refuse le build). C'est là qu'est la base de données
  ([src/lib/server/db/](../src/lib/server/db/)), et qu'on mettra l'authentification.
- `src/hooks.server.ts` : les « hooks » du serveur.
  - `init` s'exécute **une fois**, au démarrage du serveur. On y applique les migrations de la
    base ([src/hooks.server.ts](../src/hooks.server.ts)).
  - `handle` s'exécutera à **chaque requête** (on y vérifiera la session en phase 3).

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

## Tests

- `*.spec.ts` : tests lancés dans Node (logique pure). Exemple :
  [src/lib/zone.spec.ts](../src/lib/zone.spec.ts).
- `*.svelte.spec.ts` : tests de composants lancés dans un vrai navigateur Chromium (Vitest +
  Playwright). Exemple : [src/routes/page.svelte.spec.ts](../src/routes/page.svelte.spec.ts).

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
