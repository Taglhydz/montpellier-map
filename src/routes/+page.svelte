<script lang="ts">
	import PlacesMap from '#lib/components/PlacesMap.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Montpellier Map</title>
</svelte:head>

<div class="screen">
	<header class="topbar">
		<h1>Montpellier Map</h1>
		{#if data.user}
			<form method="POST" action="/logout">
				<button title="Se déconnecter">{data.user.displayName} · Se déconnecter</button>
			</form>
		{/if}
	</header>

	<main class="map">
		<PlacesMap places={data.places} />

		{#if data.places.length === 0}
			<p class="empty">Aucun lieu pour l'instant : l'ajout de lieux arrive bientôt.</p>
		{/if}
	</main>
</div>

<style>
	.screen {
		display: grid;
		grid-template-rows: auto 1fr;
		/* dvh = the visible height on mobile, without the browser bars. */
		height: 100dvh;
	}

	.topbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: calc(0.5rem + env(safe-area-inset-top)) 1rem 0.5rem;
		background: var(--color-primary);
		color: white;
	}

	h1 {
		margin: 0;
		font-size: 1.1rem;
	}

	.topbar button {
		font: inherit;
		font-size: 0.85rem;
		padding: 0.3rem 0.6rem;
		border: 1px solid rgb(255 255 255 / 0.6);
		border-radius: 999px;
		background: none;
		color: white;
		cursor: pointer;
	}

	.map {
		position: relative;
		min-height: 0;
	}

	.empty {
		position: absolute;
		top: 1rem;
		left: 50%;
		z-index: 1;
		transform: translateX(-50%);
		width: max-content;
		max-width: calc(100% - 2rem);
		margin: 0;
		padding: 0.5rem 0.9rem;
		border-radius: 0.5rem;
		background: white;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.3);
		text-align: center;
		font-size: 0.9rem;
	}
</style>
