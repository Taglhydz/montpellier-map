<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PlacesMap from '#lib/components/PlacesMap.svelte';
	import { describeRating, formatDate, formatDay, formatStars } from '#lib/format.ts';
	import { safeColor } from '#lib/map/markers.ts';
	import type { MapPlace } from '#lib/map/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// $derived: recomputed if `data` changes (e.g. after editing the place and coming back).
	let place = $derived(data.place);
	let visited = $derived(place.visits.length > 0);
	let mapPlace: MapPlace = $derived({
		id: place.id,
		name: place.name,
		lat: place.lat,
		lng: place.lng,
		category: place.category,
		visitCount: place.visits.length
	});
	let directionsUrl = $derived(
		`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`
	);
</script>

<svelte:head>
	<title>{place.name} · Montpellier Map</title>
</svelte:head>

<PageHeader title={place.name} backHref={resolve('/')} backLabel="Carte" />

<main>
	<div class="tags">
		<span class="category" style:--category-color={safeColor(place.category.color)}>
			{place.category.icon}
			{place.category.name}
		</span>
		<span class="status" class:visited>
			{visited ? `Visité ${place.visits.length} fois` : 'À visiter'}
		</span>
	</div>

	{#if place.address}
		<p class="address">{place.address}</p>
	{/if}

	<div class="map">
		<PlacesMap places={[mapPlace]} linkToPlaces={false} />
	</div>

	<p class="links">
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external link (Google Maps) -->
		<a href={directionsUrl} target="_blank" rel="noopener noreferrer">Itinéraire ↗</a>
	</p>

	<section>
		<h2>Visites</h2>
		{#if place.visits.length === 0}
			<p class="muted">Pas encore de visite. L'ajout de visites arrive bientôt.</p>
		{:else}
			<ul class="visits">
				{#each place.visits as visit (visit.id)}
					<li>
						<div class="visit-head">
							<strong>{formatDay(visit.date)}</strong>
							{#if visit.rating}
								<span class="stars" aria-label={describeRating(visit.rating)}>
									{formatStars(visit.rating)}
								</span>
							{/if}
						</div>
						{#if visit.comment}<p>{visit.comment}</p>{/if}
						<small class="muted">par {visit.createdBy}</small>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<p class="muted meta">Ajouté par {place.createdBy} le {formatDate(place.createdAt)}.</p>

	<div class="actions">
		<a class="button" href={resolve('/places/[id=integer]/edit', { id: place.id })}>Modifier</a>
		<form
			method="POST"
			action="?/delete"
			use:enhance={({ cancel }) => {
				// Nothing is sent if the user changes their mind.
				if (!confirm(`Supprimer « ${place.name} » et toutes ses visites ?`)) cancel();
			}}
		>
			<button class="button danger">Supprimer</button>
		</form>
	</div>
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom));
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.category,
	.status {
		padding: 0.25rem 0.65rem;
		border-radius: 999px;
		font-size: 0.9rem;
	}

	.category {
		border: 2px solid var(--category-color);
	}

	.status {
		background: #f1f1f1;
	}

	.status.visited {
		background: #e3f4e8;
		color: #1e6b36;
	}

	.address,
	.links {
		margin: 0;
	}

	.map {
		height: 220px;
		border-radius: 0.5rem;
		overflow: hidden;
	}

	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.1rem;
	}

	.visits {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.visits li {
		padding: 0.75rem;
		border: 1px solid #e2e2e2;
		border-radius: 0.5rem;
	}

	.visits p {
		margin: 0.35rem 0;
	}

	.visit-head {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.stars {
		color: #e5a000;
		letter-spacing: 0.05em;
	}

	.muted {
		color: var(--color-muted);
	}

	.meta {
		margin: 0;
		font-size: 0.85rem;
	}

	.actions {
		display: flex;
		gap: 0.75rem;
	}

	.actions form {
		display: contents;
	}

	.button {
		flex: 1;
		padding: 0.65rem;
		border: 1px solid var(--color-primary);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-primary);
		font: inherit;
		text-align: center;
		text-decoration: none;
		cursor: pointer;
	}

	.danger {
		border-color: var(--color-error);
		color: var(--color-error);
	}
</style>
