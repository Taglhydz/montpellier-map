<script lang="ts">
	import { resolve } from '$app/paths';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import PlacesMap from '#lib/components/PlacesMap.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Montpellier Map</title>
</svelte:head>

<div class="screen">
	<AppHeader view="map" user={data.user} />
	<FilterBar filters={data.filters} categories={data.categories} resultCount={data.places.length} />

	<main class="map">
		<PlacesMap places={data.places} />

		{#if data.total === 0}
			<p class="notice">Aucun lieu pour l'instant : ajoute le premier !</p>
		{:else if data.places.length === 0}
			<p class="notice">Aucun lieu ne correspond à ces filtres.</p>
		{/if}

		<a class="add" href={resolve('/places/new')}>+ Ajouter un lieu</a>
	</main>
</div>

<style>
	.screen {
		display: grid;
		grid-template-rows: auto auto 1fr;
		/* dvh = the visible height on mobile, without the browser bars. */
		height: 100dvh;
	}

	.map {
		position: relative;
		min-height: 0;
	}

	.notice {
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

	.add {
		position: absolute;
		left: 50%;
		bottom: calc(1.75rem + env(safe-area-inset-bottom));
		z-index: 1;
		transform: translateX(-50%);
		padding: 0.75rem 1.25rem;
		border-radius: 999px;
		background: var(--color-primary);
		color: white;
		font-weight: 600;
		text-decoration: none;
		white-space: nowrap;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.3);
	}
</style>
