<script lang="ts">
	import { ZONE_CENTER } from '#lib/zone.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const appName = 'Montpellier Map';
	const center = `${ZONE_CENTER.lat.toFixed(3)}, ${ZONE_CENTER.lng.toFixed(3)}`;
</script>

<svelte:head>
	<title>{appName}</title>
</svelte:head>

<main>
	<h1>{appName}</h1>
	{#if data.user}
		<p>Bonjour {data.user.displayName} !</p>
	{/if}
	<p>Les lieux découverts à Montpellier et alentours.</p>
	<p class="hint">La carte arrive bientôt (centre de la zone : {center}).</p>

	<form method="POST" action="/logout">
		<button>Se déconnecter</button>
	</form>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 2rem 1rem;
		font-family: system-ui, sans-serif;
	}

	.hint {
		color: #666;
	}

	button {
		font: inherit;
		padding: 0.4rem 0.75rem;
	}
</style>
