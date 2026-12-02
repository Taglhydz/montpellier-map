<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import VisitForm from '#lib/components/VisitForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Modifier la visite · {data.place.name} · Montpellier Map</title>
</svelte:head>

<PageHeader
	title="Modifier la visite"
	backHref={resolve('/places/[id=integer]', { id: data.place.id })}
	backLabel={data.place.name}
/>

<main>
	<VisitForm
		action="?/update"
		values={form?.values ?? data.values}
		errors={form?.errors}
		existingPhotos={data.photos}
		submitLabel="Enregistrer"
	/>

	<form
		method="POST"
		action="?/delete"
		use:enhance={({ cancel }) => {
			if (!confirm('Supprimer cette visite et ses photos ?')) cancel();
		}}
	>
		<button class="danger">Supprimer la visite</button>
	</form>
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom));
	}

	.danger {
		width: 100%;
		padding: 0.65rem;
		border: 1px solid var(--color-error);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-error);
		font: inherit;
		cursor: pointer;
	}
</style>
