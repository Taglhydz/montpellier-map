<script lang="ts">
	import { ZONE_CENTER } from '#lib/zone.ts';

	const appName = 'Montpellier Map';
	const center = `${ZONE_CENTER.lat.toFixed(3)}, ${ZONE_CENTER.lng.toFixed(3)}`;
</script>

<svelte:head>
	<title>{appName}</title>
</svelte:head>

<main>
	<h1>{appName}</h1>
	<p>Les lieux découverts à Montpellier et alentours.</p>
	<p class="hint">La carte arrive bientôt (centre de la zone : {center}).</p>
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
</style>
