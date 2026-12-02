<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PlaceForm from '#lib/components/PlaceForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Modifier {data.place.name} · Montpellier Map</title>
</svelte:head>

<PageHeader
	title="Modifier le lieu"
	backHref={resolve('/places/[id=integer]', { id: data.place.id })}
	backLabel={data.place.name}
/>

<main>
	<PlaceForm
		categories={data.categories}
		values={form?.values ?? data.values}
		errors={form?.errors}
		submitLabel="Enregistrer"
	/>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom));
	}
</style>
