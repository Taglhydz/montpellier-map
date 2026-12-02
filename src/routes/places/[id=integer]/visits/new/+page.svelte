<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import VisitForm from '#lib/components/VisitForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Nouvelle visite · {data.place.name} · Montpellier Map</title>
</svelte:head>

<PageHeader
	title="Nouvelle visite"
	backHref={resolve('/places/[id=integer]', { id: data.place.id })}
	backLabel={data.place.name}
/>

<main>
	<VisitForm values={form?.values} errors={form?.errors} submitLabel="Enregistrer la visite" />
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom));
	}
</style>
