<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		countActiveFilters,
		DEFAULT_FILTERS,
		filtersFromForm,
		filtersToParams,
		type Filters
	} from '../filters.ts';

	type Props = {
		filters: Filters;
		categories: { id: number; name: string; icon: string }[];
		/** The list shows the sort order; the map does not need it. */
		showSort?: boolean;
		/** Number of places shown, for the button that closes the panel. */
		resultCount: number;
	};

	let { filters, categories, showSort = false, resultCount }: Props = $props();

	let form: HTMLFormElement;
	let open = $state(false);
	let active = $derived(countActiveFilters(filters));

	/**
	 * With JavaScript, the form is not sent the browser's way: the URL is rebuilt without the
	 * empty fields, and SvelteKit navigates to it without reloading the page (the server
	 * filters again and the map updates). Without JavaScript, the plain GET form still works.
	 */
	function apply() {
		navigate(filtersFromForm(new FormData(form)));
	}

	function navigate(next: Filters) {
		// replace: no new history entry per keystroke; reset: false keeps the scroll and the
		// focus (the cursor stays in the search field).
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- same page, only the query string changes
		void goto(`?${filtersToParams(next)}`, { replace: true, reset: false });
	}

	// The search runs 300 ms after the last keystroke.
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	function onSearchInput() {
		clearTimeout(searchTimer);
		searchTimer = setTimeout(apply, 300);
	}
</script>

<form
	method="GET"
	class="filters"
	bind:this={form}
	onsubmit={(event) => {
		event.preventDefault();
		open = false;
		apply();
	}}
	onchange={(event) => {
		// Checkboxes, radios and selects apply at once; the text field has its own timer.
		if ((event.target as HTMLElement).getAttribute('type') !== 'search') apply();
	}}
>
	<div class="row">
		<input
			type="search"
			name="q"
			value={filters.q}
			placeholder="Rechercher un lieu…"
			aria-label="Rechercher un lieu"
			autocomplete="off"
			enterkeyhint="search"
			oninput={onSearchInput}
		/>
		<button
			type="button"
			class="toggle"
			class:active={active > 0}
			aria-expanded={open}
			aria-controls="filters-panel"
			onclick={() => (open = !open)}
		>
			Filtres{active > 0 ? ` (${active})` : ''}
		</button>
	</div>

	<!-- Hidden but still in the form: its fields are sent with every search. -->
	<div class="panel" id="filters-panel" hidden={!open}>
		<fieldset>
			<legend>Catégories</legend>
			<div class="chips">
				{#each categories as category (category.id)}
					<label class="chip">
						<input
							type="checkbox"
							name="categorie"
							value={category.id}
							checked={filters.categories.includes(category.id)}
						/>
						<span>{category.icon} {category.name}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>Statut</legend>
			<div class="chips">
				{#each [['', 'Tous', 'all'], ['a-visiter', 'À visiter', 'to-visit'], ['visite', 'Visités', 'visited']] as [value, label, status] (value)}
					<label class="chip">
						<input type="radio" name="statut" {value} checked={filters.status === status} />
						<span>{label}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<label class="select">
			<span>Note moyenne</span>
			<select name="note" value={filters.minStars === null ? '' : String(filters.minStars)}>
				<option value="">Toutes</option>
				{#each [1, 2, 3, 4, 5] as stars (stars)}
					<option value={String(stars)}>{'★'.repeat(stars)}{stars < 5 ? ' et plus' : ''}</option>
				{/each}
			</select>
		</label>

		{#if showSort}
			<label class="select">
				<span>Trier par</span>
				<select name="tri" value={{ recent: 'recent', rating: 'note', name: 'nom' }[filters.sort]}>
					<option value="recent">Visite la plus récente</option>
					<option value="note">Meilleure note</option>
					<option value="nom">Nom</option>
				</select>
			</label>
		{:else}
			<input
				type="hidden"
				name="tri"
				value={{ recent: 'recent', rating: 'note', name: 'nom' }[filters.sort]}
			/>
		{/if}

		<div class="actions">
			<button type="button" class="reset" onclick={() => navigate(DEFAULT_FILTERS)}>
				Réinitialiser
			</button>
			<button type="submit" class="submit">
				Voir {resultCount} lieu{resultCount > 1 ? 'x' : ''}
			</button>
		</div>
	</div>
</form>

<style>
	.filters {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.6rem 1rem;
		background: white;
		border-bottom: 1px solid #ddd;
	}

	.row {
		display: flex;
		gap: 0.5rem;
	}

	input[type='search'] {
		flex: 1;
		min-width: 0;
		font: inherit;
		padding: 0.5rem 0.75rem;
		border: 1px solid #999;
		border-radius: 999px;
	}

	.toggle {
		font: inherit;
		padding: 0.5rem 0.9rem;
		border: 1px solid var(--color-primary);
		border-radius: 999px;
		background: white;
		color: var(--color-primary);
		cursor: pointer;
		white-space: nowrap;
	}

	.toggle.active {
		background: var(--color-primary);
		color: white;
	}

	.panel {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		max-height: 60dvh;
		overflow-y: auto;
	}

	.panel[hidden] {
		display: none;
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: none;
		min-width: 0;
	}

	legend,
	.select > span {
		margin-bottom: 0.35rem;
		padding: 0;
		font-weight: 600;
		font-size: 0.9rem;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.chip input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.chip span {
		display: inline-block;
		padding: 0.35rem 0.7rem;
		border: 1px solid #bbb;
		border-radius: 999px;
		font-size: 0.9rem;
		cursor: pointer;
	}

	.chip input:checked + span {
		border-color: var(--color-primary);
		background: #e3f0f5;
		color: var(--color-primary);
		font-weight: 600;
	}

	.chip input:focus-visible + span {
		outline: 2px solid var(--color-primary);
		outline-offset: 2px;
	}

	.select {
		display: flex;
		flex-direction: column;
	}

	select {
		font: inherit;
		padding: 0.5rem;
		border: 1px solid #999;
		border-radius: 0.5rem;
		background: white;
	}

	.actions {
		display: flex;
		gap: 0.5rem;
	}

	.actions button {
		flex: 1;
		font: inherit;
		padding: 0.6rem;
		border-radius: 0.5rem;
		cursor: pointer;
	}

	.reset {
		border: 1px solid #999;
		background: white;
	}

	.submit {
		border: none;
		background: var(--color-primary);
		color: white;
	}
</style>
