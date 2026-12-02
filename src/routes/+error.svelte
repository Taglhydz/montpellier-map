<script lang="ts">
	// $app/state: information about the current page (URL, status, error…), reactive.
	import { browser } from '$app/env';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	// An error while offline is almost always "the server could not be reached".
	let offline = $derived(browser && !navigator.onLine);
	let title = $derived(
		offline
			? 'Pas de connexion'
			: page.status === 404
				? 'Page introuvable'
				: 'Une erreur est survenue'
	);
	let message = $derived(
		offline
			? 'Cette action a besoin d’Internet. Réessaie quand le réseau sera revenu.'
			: page.status === 404 && page.error?.message === 'Not Found'
				? 'Cette adresse ne mène nulle part.'
				: page.error?.message
	);
</script>

<svelte:head>
	<title>{title} · Montpellier Map</title>
</svelte:head>

<main>
	{#if !offline}<p class="code">{page.status}</p>{/if}
	<h1>{title}</h1>
	<p>{message}</p>
	<a href={resolve('/')}>Retour à la carte</a>
</main>

<style>
	main {
		max-width: 30rem;
		margin: 0 auto;
		padding: 4rem 1rem;
		text-align: center;
	}

	.code {
		margin: 0;
		font-size: 3rem;
		font-weight: 700;
		color: var(--color-primary);
	}

	a {
		color: var(--color-primary);
	}
</style>
