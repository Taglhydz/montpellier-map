<script lang="ts">
	import { describeRating } from '../format.ts';

	type Props = {
		/** Half-stars, 1–10, or null for "no rating". Bindable. */
		value?: number | null;
		/** Name of the form field (sent as "1"…"10", or "" without rating). */
		name?: string;
		onchange?: () => void;
	};

	let { value = $bindable(null), name = 'rating', onchange }: Props = $props();

	const HALVES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
	/** Material Design star, drawn in a 24×24 box: each half is a 12×24 window on it. */
	const STAR =
		'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z';

	// Preview while the pointer hovers a half-star; otherwise the chosen value.
	let hovered = $state<number | null>(null);
	let shown = $derived(hovered ?? value ?? 0);
	// One id per component on the page, for the label/input pairs.
	const uid = $props.id();

	function select(half: number | null) {
		value = half;
		onchange?.();
	}
</script>

<fieldset class="rating">
	<legend>Note <small>(facultative)</small></legend>

	<div class="stars" role="presentation" onpointerleave={() => (hovered = null)}>
		{#each HALVES as half (half)}
			<input
				type="radio"
				class="visually-hidden"
				id="{uid}-{half}"
				{name}
				value={String(half)}
				checked={value === half}
				onchange={() => select(half)}
			/>
			<label
				for="{uid}-{half}"
				class="half"
				class:filled={half <= shown}
				onpointerenter={() => (hovered = half)}
			>
				<span class="visually-hidden">{describeRating(half)}</span>
				<svg viewBox="{half % 2 ? 0 : 12} 0 12 24" aria-hidden="true">
					<path d={STAR} />
				</svg>
			</label>
		{/each}
	</div>

	<div class="summary">
		<input
			type="radio"
			class="visually-hidden"
			id="{uid}-none"
			aria-label="Pas de note"
			{name}
			value=""
			checked={value === null}
			onchange={() => select(null)}
		/>
		<span aria-hidden="true">{value ? describeRating(value) : 'Pas de note'}</span>
		{#if value !== null}
			<label for="{uid}-none" class="clear">Effacer</label>
		{/if}
	</div>
</fieldset>

<style>
	.rating {
		margin: 0;
		padding: 0;
		border: none;
		min-width: 0;
	}

	legend {
		padding: 0;
		margin-bottom: 0.35rem;
		font-weight: 600;
	}

	small {
		font-weight: normal;
		color: var(--color-muted);
	}

	.stars {
		display: inline-flex;
	}

	.half {
		display: block;
		width: 1.25rem;
		height: 2.5rem;
		cursor: pointer;
	}

	.half svg {
		display: block;
		width: 100%;
		height: 100%;
		fill: #d9d9d9;
	}

	.half.filled svg {
		fill: #f5b301;
	}

	/* Keyboard focus is on the hidden radio: show it on its star. */
	input:focus-visible + .half {
		outline: 2px solid var(--color-primary);
		outline-offset: 1px;
		border-radius: 2px;
	}

	.summary {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		font-size: 0.9rem;
		color: var(--color-muted);
	}

	.clear {
		color: var(--color-primary);
		text-decoration: underline;
		cursor: pointer;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
</style>
