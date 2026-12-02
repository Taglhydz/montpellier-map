<script lang="ts">
	import { enhance } from '$app/forms';
	import { earliestPhotoDay } from '../photo-date.ts';
	import {
		COMMENT_MAX_LENGTH,
		MAX_PHOTOS,
		todayInFrance,
		type VisitFormErrors,
		type VisitFormValues
	} from '../visit-form.ts';
	import StarRating from './StarRating.svelte';

	type ExistingPhoto = { id: number };

	type Props = {
		values?: Partial<VisitFormValues>;
		errors?: VisitFormErrors;
		/** Photos already saved (edit form): each can be ticked for removal. */
		existingPhotos?: ExistingPhoto[];
		submitLabel: string;
		/** Form action, e.g. "?/update" on a page with several actions. */
		action?: string;
	};

	let { values = {}, errors = {}, existingPhotos = [], submitLabel, action }: Props = $props();

	const initial = () => values;
	let date = $state(initial().date || todayInFrance());
	let rating = $state(initial().rating ? Number(initial().rating) : null);
	let comment = $state(initial().comment ?? '');
	let submitting = $state(false);

	let shown = $derived({ ...errors });
	function clearError(field: keyof VisitFormErrors) {
		if (shown[field]) shown = { ...shown, [field]: undefined };
	}

	// Photos chosen in this form (not yet sent).
	let files = $state<File[]>([]);
	/** The date was changed by hand: photos must not overwrite it. */
	let dateTouched = $state(Boolean(initial().date));
	let dateFromPhotos = $state(false);

	// Preview URLs of the chosen photos; revoked when the selection changes (frees the memory).
	let previews = $derived(files.map((file) => URL.createObjectURL(file)));
	$effect(() => {
		const urls = previews;
		return () => urls.forEach((url) => URL.revokeObjectURL(url));
	});

	async function onPhotosChange(event: Event & { currentTarget: HTMLInputElement }) {
		files = [...(event.currentTarget.files ?? [])];
		clearError('photos');
		if (dateTouched) return;
		const day = await earliestPhotoDay(files);
		if (day && !dateTouched) {
			date = day;
			dateFromPhotos = true;
			clearError('date');
		}
	}
</script>

<form
	method="POST"
	{action}
	enctype="multipart/form-data"
	novalidate
	use:enhance={() => {
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	}}
>
	<div class="field">
		<label for="visit-date">Date de la visite</label>
		<input
			id="visit-date"
			type="date"
			name="date"
			bind:value={date}
			max={todayInFrance()}
			oninput={() => {
				dateTouched = true;
				dateFromPhotos = false;
				clearError('date');
			}}
			aria-invalid={shown.date ? 'true' : undefined}
			aria-describedby={shown.date ? 'date-error' : dateFromPhotos ? 'date-hint' : undefined}
		/>
		{#if shown.date}
			<span class="error" id="date-error">{shown.date}</span>
		{:else if dateFromPhotos}
			<span class="hint" id="date-hint">Date reprise des photos.</span>
		{/if}
	</div>

	<StarRating bind:value={rating} onchange={() => clearError('rating')} />
	{#if shown.rating}<span class="error">{shown.rating}</span>{/if}

	<div class="field">
		<label for="visit-comment">Commentaire <small>(facultatif)</small></label>
		<textarea
			id="visit-comment"
			name="comment"
			rows="4"
			maxlength={COMMENT_MAX_LENGTH}
			bind:value={comment}
			oninput={() => clearError('comment')}
			aria-invalid={shown.comment ? 'true' : undefined}
			aria-describedby={shown.comment ? 'comment-error' : undefined}></textarea>
		{#if shown.comment}<span class="error" id="comment-error">{shown.comment}</span>{/if}
	</div>

	{#if existingPhotos.length > 0}
		<fieldset class="field">
			<legend>Photos enregistrées</legend>
			<p class="hint">Coche celles à supprimer.</p>
			<div class="grid">
				{#each existingPhotos as photo (photo.id)}
					<label class="existing">
						<img src="/photos/{photo.id}/thumb" alt="" loading="lazy" />
						<span><input type="checkbox" name="removePhotos" value={photo.id} /> Supprimer</span>
					</label>
				{/each}
			</div>
		</fieldset>
	{/if}

	<div class="field">
		<label for="visit-photos">
			{existingPhotos.length > 0 ? 'Ajouter des photos' : 'Photos'}
			<small>(facultatif, {MAX_PHOTOS} au maximum)</small>
		</label>
		<input
			id="visit-photos"
			type="file"
			name="photos"
			accept="image/*"
			multiple
			onchange={onPhotosChange}
			aria-invalid={shown.photos ? 'true' : undefined}
			aria-describedby={shown.photos ? 'photos-error' : undefined}
		/>
		{#if shown.photos}<span class="error" id="photos-error">{shown.photos}</span>{/if}
		{#if previews.length > 0}
			<div class="grid">
				{#each previews as url (url)}
					<img src={url} alt="" />
				{/each}
			</div>
		{/if}
	</div>

	<button class="submit" disabled={submitting}>
		{submitting ? (files.length > 0 ? 'Envoi des photos…' : 'Enregistrement…') : submitLabel}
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

	.field > label,
	legend {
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

	input[type='date'],
	textarea {
		font: inherit;
		padding: 0.6rem 0.75rem;
		border: 1px solid #999;
		border-radius: 0.5rem;
		background: white;
	}

	textarea {
		resize: vertical;
	}

	[aria-invalid='true'] {
		border-color: var(--color-error);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
		gap: 0.5rem;
	}

	.grid img {
		width: 100%;
		aspect-ratio: 1;
		object-fit: cover;
		border-radius: 0.4rem;
	}

	.existing {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: 0.85rem;
	}

	.hint {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.9rem;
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
