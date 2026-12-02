<script lang="ts">
	// $app/state: information about the current page (URL, status, error…), reactive.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status === 404 ? 'Introuvable' : 'Erreur'} · Montpellier Map</title>
</svelte:head>

<main>
	<p class="code">{page.status}</p>
	<h1>{page.status === 404 ? 'Page introuvable' : 'Une erreur est survenue'}</h1>
	<p>
		{page.status === 404 && page.error?.message === 'Not Found'
			? 'Cette adresse ne mène nulle part.'
			: page.error?.message}
	</p>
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
