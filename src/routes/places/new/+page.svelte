<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PlaceForm from '#lib/components/PlaceForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Nouveau lieu · Montpellier Map</title>
</svelte:head>

<PageHeader title="Nouveau lieu" backHref={resolve('/')} backLabel="Carte" />

<main>
	<PlaceForm
		categories={data.categories}
		values={form?.values ?? data.initial}
		errors={form?.errors}
		submitLabel="Ajouter le lieu"
	/>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom));
	}
</style>
