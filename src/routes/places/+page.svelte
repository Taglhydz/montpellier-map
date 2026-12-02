<script lang="ts">
	import { resolve } from '$app/paths';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import { describeRating, formatDay } from '#lib/format.ts';
	import { safeColor } from '#lib/map/markers.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** 7.5 half-stars → "3,8". */
	function averageStars(rating: number): string {
		return (rating / 2).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
	}
</script>

<svelte:head>
	<title>Liste des lieux · Montpellier Map</title>
</svelte:head>

<AppHeader view="list" user={data.user} />
<FilterBar
	filters={data.filters}
	categories={data.categories}
	resultCount={data.places.length}
	showSort
/>

<main>
	<p class="count" aria-live="polite">
		{data.places.length} lieu{data.places.length > 1 ? 'x' : ''}
		{data.places.length < data.total ? `sur ${data.total}` : ''}
	</p>

	{#if data.total === 0}
		<p class="empty">Aucun lieu pour l'instant : ajoute le premier !</p>
	{:else if data.places.length === 0}
		<p class="empty">Aucun lieu ne correspond à ces filtres.</p>
	{:else}
		<ul>
			{#each data.places as place (place.id)}
				<li>
					<a href={resolve('/places/[id=integer]', { id: place.id })}>
						<span
							class="icon"
							style:--category-color={safeColor(place.category.color)}
							aria-hidden="true"
						>
							{place.category.icon}
						</span>
						<span class="body">
							<strong>{place.name}</strong>
							<span class="meta">
								{place.category.name} ·
								{place.visitCount > 0 ? `visité ${place.visitCount} fois` : 'à visiter'}
							</span>
							{#if place.lastVisit}
								<span class="meta">Dernière visite : {formatDay(place.lastVisit)}</span>
							{/if}
							{#if place.address}<span class="meta address">{place.address}</span>{/if}
						</span>
						{#if place.averageRating !== null}
							<span
								class="rating"
								aria-label="Note moyenne : {describeRating(Math.round(place.averageRating))}"
							>
								★ {averageStars(place.averageRating)}
							</span>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	<a class="add" href={resolve('/places/new')}>+ Ajouter un lieu</a>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 0.75rem 1rem calc(6rem + env(safe-area-inset-bottom));
	}

	.count {
		margin: 0 0 0.75rem;
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.empty {
		margin: 2rem 0;
		text-align: center;
		color: var(--color-muted);
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li a {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		padding: 0.75rem;
		border: 1px solid #e2e2e2;
		border-radius: 0.6rem;
		color: inherit;
		text-decoration: none;
	}

	li a:hover,
	li a:focus-visible {
		border-color: var(--color-primary);
	}

	.icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border: 2px solid var(--category-color);
		border-radius: 50%;
		font-size: 1.2rem;
	}

	.body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}

	.meta {
		color: var(--color-muted);
		font-size: 0.85rem;
	}

	.address {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.rating {
		flex: none;
		color: #8a5a00;
		font-weight: 600;
		white-space: nowrap;
	}

	.add {
		position: fixed;
		left: 50%;
		bottom: calc(1.75rem + env(safe-area-inset-bottom));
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
