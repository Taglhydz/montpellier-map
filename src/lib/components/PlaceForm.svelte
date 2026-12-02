<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PlaceFormErrors, PlaceFormValues } from '../place-form.ts';
	import type { LatLng } from '../zone.ts';
	import LocationPicker from './LocationPicker.svelte';

	type CategoryOption = { id: number; name: string; icon: string };

	type Props = {
		categories: CategoryOption[];
		/** Initial values: the place being edited, or what was typed before a validation error. */
		values?: Partial<PlaceFormValues>;
		errors?: PlaceFormErrors;
		submitLabel: string;
		tileUrl?: string;
	};

	let { categories, values = {}, errors = {}, submitLabel, tileUrl }: Props = $props();

	function toPosition(lat?: string, lng?: string): LatLng | null {
		const point = { lat: Number(lat), lng: Number(lng) };
		return lat && lng && Number.isFinite(point.lat) && Number.isFinite(point.lng) ? point : null;
	}

	// The form keeps its own copy of the values: the props only give the starting point.
	// (Svelte warns when $state copies a prop; here it is exactly what we want, hence the functions.)
	const initial = () => values;
	let name = $state(initial().name ?? '');
	let categoryId = $state(initial().categoryId ?? '');
	let position = $state(toPosition(initial().lat, initial().lng));
	let address = $state(initial().address ?? '');
	let submitting = $state(false);

	// Errors shown under the fields. A $derived recomputes from the `errors` prop after each
	// submit, and since Svelte 5.25 it can also be overwritten locally: a field's error is
	// hidden as soon as the user changes that field.
	let shown = $derived({ ...errors });

	function clearError(field: keyof PlaceFormErrors) {
		if (shown[field]) shown = { ...shown, [field]: undefined };
	}
</script>

<form
	method="POST"
	novalidate
	use:enhance={() => {
		submitting = true;
		return async ({ update }) => {
			// reset: false keeps what was typed if the server sends the form back with errors.
			await update({ reset: false });
			submitting = false;
		};
	}}
>
	<div class="field">
		<label for="place-name">Nom</label>
		<input
			id="place-name"
			name="name"
			bind:value={name}
			oninput={() => clearError('name')}
			maxlength="100"
			autocomplete="off"
			aria-invalid={shown.name ? 'true' : undefined}
			aria-describedby={shown.name ? 'name-error' : undefined}
		/>
		{#if shown.name}<span class="error" id="name-error">{shown.name}</span>{/if}
	</div>

	<div class="field">
		<label for="place-category">Catégorie</label>
		<select
			id="place-category"
			name="categoryId"
			bind:value={categoryId}
			onchange={() => clearError('categoryId')}
			aria-invalid={shown.categoryId ? 'true' : undefined}
			aria-describedby={shown.categoryId ? 'category-error' : undefined}
		>
			<option value="" disabled>Choisir une catégorie…</option>
			{#each categories as category (category.id)}
				<option value={String(category.id)}>{category.icon} {category.name}</option>
			{/each}
		</select>
		{#if shown.categoryId}
			<span class="error" id="category-error">{shown.categoryId}</span>
		{/if}
	</div>

	<fieldset class="field">
		<legend>Emplacement</legend>
		<LocationPicker
			bind:position
			bind:address
			onpoi={(poiName: string) => {
				// Picking "Musée Fabre" in the search fills in the name, unless one was typed.
				if (!name.trim()) {
					name = poiName;
					clearError('name');
				}
			}}
			{tileUrl}
		/>
		<input type="hidden" name="lat" value={position?.lat ?? ''} />
		<input type="hidden" name="lng" value={position?.lng ?? ''} />
		{#if shown.position && !position}
			<span class="error" role="alert">{shown.position}</span>
		{/if}
	</fieldset>

	<div class="field">
		<label for="place-address">
			Adresse <small>(remplie automatiquement, modifiable)</small>
		</label>
		<input
			id="place-address"
			name="address"
			bind:value={address}
			oninput={() => clearError('address')}
			maxlength="200"
			autocomplete="off"
			aria-invalid={shown.address ? 'true' : undefined}
			aria-describedby={shown.address ? 'address-error' : undefined}
		/>
		{#if shown.address}<span class="error" id="address-error">{shown.address}</span>{/if}
	</div>

	<button class="submit" disabled={submitting}>
		{submitting ? 'Enregistrement…' : submitLabel}
	</button>
</form>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin: 0;
		padding: 0;
		border: none;
		min-width: 0;
	}

	legend,
	.field > label {
		font-weight: 600;
	}

	legend {
		padding: 0;
		margin-bottom: 0.35rem;
	}

	small {
		font-weight: normal;
		color: var(--color-muted);
	}

	input,
	select {
		font: inherit;
		padding: 0.6rem 0.75rem;
		border: 1px solid #999;
		border-radius: 0.5rem;
		background: white;
	}

	[aria-invalid='true'] {
		border-color: var(--color-error);
	}

	.error {
		color: var(--color-error);
		font-size: 0.9rem;
	}

	.submit {
		font: inherit;
		padding: 0.75rem;
		border: none;
		border-radius: 0.5rem;
		background: var(--color-primary);
		color: white;
		cursor: pointer;
	}

	.submit:disabled {
		opacity: 0.6;
	}
</style>
