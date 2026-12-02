<script lang="ts">
	import 'leaflet/dist/leaflet.css';
	import type { Map as LeafletMap, Marker } from 'leaflet';
	import { onMount } from 'svelte';
	import {
		MIN_QUERY_LENGTH,
		reverseGeocode,
		searchPlaces,
		type GeocodingResult
	} from '../geocoding.ts';
	import { DEFAULT_ZOOM, LOCATE_ZOOM, OSM_TILE_URL } from '../map/config.ts';
	import { createZoneMap, getCurrentPosition, loadLeaflet, type Leaflet } from '../map/leaflet.ts';
	import { isInZone, ZONE_CENTER, type LatLng } from '../zone.ts';

	type Props = {
		/** Chosen point; `$bindable` lets the parent read and write it with `bind:position`. */
		position?: LatLng | null;
		/** Address of the point, filled in automatically (the parent can still edit it). */
		address?: string;
		/** Called with the name of a point of interest picked in the search results. */
		onpoi?: (name: string) => void;
		/** Overridable for tests, which must not download real tiles. */
		tileUrl?: string;
	};

	let {
		position = $bindable(null),
		address = $bindable(''),
		onpoi,
		tileUrl = OSM_TILE_URL
	}: Props = $props();

	let container: HTMLDivElement;
	let L = $state<Leaflet>();
	let map = $state<LeafletMap>();
	let marker: Marker | undefined;

	let query = $state('');
	let results = $state<GeocodingResult[]>([]);
	let searching = $state(false);
	let searched = $state(false);
	let locating = $state(false);
	let addressLoading = $state(false);
	let message = $state<string | null>(null);
	let addressRequest: AbortController | undefined;

	onMount(() => {
		let destroyed = false;
		let instance: LeafletMap | undefined;

		void loadLeaflet().then((leaflet) => {
			if (destroyed) return;
			instance = createZoneMap(leaflet, container, {
				tileUrl,
				center: position ?? ZONE_CENTER,
				zoom: position ? LOCATE_ZOOM : DEFAULT_ZOOM
			});
			// A tap on the map places the point there.
			instance.on('click', (event) => {
				choosePoint({ lat: event.latlng.lat, lng: event.latlng.lng });
			});
			L = leaflet;
			map = instance;
		});

		return () => {
			destroyed = true;
			addressRequest?.abort();
			instance?.remove();
		};
	});

	// Keeps the marker on `position`, whoever changed it (tap, drag, search, parent).
	$effect(() => {
		if (!L || !map) return;
		if (!position) {
			marker?.remove();
			marker = undefined;
			return;
		}
		if (marker) {
			marker.setLatLng(position);
			return;
		}
		const icon = L.divIcon({
			html: '<span class="picker-pin"></span>',
			className: 'picker-marker',
			iconSize: [30, 30],
			iconAnchor: [15, 28]
		});
		marker = L.marker(position, { icon, draggable: true, title: 'Emplacement du lieu' }).addTo(map);
		marker.on('dragend', () => {
			const { lat, lng } = marker!.getLatLng();
			choosePoint({ lat, lng });
		});
	});

	/** Sets the point (if it is inside the zone) and looks up its address. */
	function choosePoint(point: LatLng, knownAddress?: string) {
		if (!isInZone(point)) {
			message = 'Cet endroit est en dehors de la zone de la carte.';
			// Puts a dragged marker back where it was.
			if (position) marker?.setLatLng(position);
			return;
		}
		message = null;
		position = point;
		if (knownAddress) {
			addressRequest?.abort();
			address = knownAddress;
		} else {
			void lookUpAddress(point);
		}
	}

	async function lookUpAddress(point: LatLng) {
		addressRequest?.abort();
		const request = new AbortController();
		addressRequest = request;
		addressLoading = true;
		try {
			address = (await reverseGeocode(point, { signal: request.signal })) ?? '';
		} catch {
			if (!request.signal.aborted) address = '';
		} finally {
			if (!request.signal.aborted) addressLoading = false;
		}
	}

	// Search as you type, 300 ms after the last keystroke; a new keystroke cancels the previous search.
	$effect(() => {
		const q = query.trim();
		if (q.length < MIN_QUERY_LENGTH) {
			results = [];
			searched = false;
			return;
		}
		const request = new AbortController();

		async function search() {
			searching = true;
			try {
				results = await searchPlaces(q, { signal: request.signal });
				searched = true;
			} catch {
				if (request.signal.aborted) return;
				results = [];
				message = "La recherche d'adresse ne répond pas. Touche la carte pour placer le lieu.";
			} finally {
				if (!request.signal.aborted) searching = false;
			}
		}

		const timer = setTimeout(() => void search(), 300);
		return () => {
			clearTimeout(timer);
			request.abort();
		};
	});

	function chooseResult(result: GeocodingResult) {
		const point = { lat: result.lat, lng: result.lng };
		// A named place has no street address in its result: look it up from its position.
		choosePoint(point, result.kind === 'address' ? result.label : undefined);
		if (result.name) onpoi?.(result.name);
		map?.setView(point, Math.max(map.getZoom(), LOCATE_ZOOM));
		query = '';
	}

	async function useMyPosition() {
		locating = true;
		const result = await getCurrentPosition();
		locating = false;
		if (!result.ok) {
			message = result.message;
			return;
		}
		choosePoint(result.position);
		if (isInZone(result.position))
			map?.setView(result.position, Math.max(map.getZoom(), LOCATE_ZOOM));
	}
</script>

<div class="picker">
	<label class="search">
		<span>Rechercher une adresse ou un lieu</span>
		<input
			type="search"
			bind:value={query}
			placeholder="Musée Fabre, 12 rue de la Loge…"
			autocomplete="off"
			enterkeyhint="search"
			onkeydown={(event) => {
				// Enter must not submit the whole place form.
				if (event.key === 'Enter') event.preventDefault();
			}}
		/>
	</label>

	{#if results.length > 0}
		<ul class="results" aria-label="Résultats de la recherche">
			{#each results as result (`${result.lat},${result.lng},${result.label}`)}
				<li>
					<button type="button" onclick={() => chooseResult(result)}>
						<span aria-hidden="true">{result.kind === 'poi' ? '📍' : '🏠'}</span>
						{result.label}
					</button>
				</li>
			{/each}
		</ul>
	{:else if searching}
		<p class="hint">Recherche…</p>
	{:else if searched}
		<p class="hint">Aucun résultat dans la zone de la carte.</p>
	{/if}

	<div class="map-box">
		<div class="map" bind:this={container}></div>
		<button type="button" class="here" onclick={useMyPosition} disabled={locating}>
			{locating ? 'Localisation…' : '◎ Je suis ici'}
		</button>
	</div>
	<p class="hint">Touche la carte pour placer le lieu, puis fais glisser le repère pour ajuster.</p>

	<p class="status" aria-live="polite">
		{#if !position}
			Aucun emplacement choisi.
		{:else if addressLoading}
			Recherche de l'adresse…
		{:else}
			Emplacement choisi{address ? ` : ${address}` : ' (adresse inconnue)'}.
		{/if}
	</p>

	{#if message}
		<p class="error" role="alert">{message}</p>
	{/if}
</div>

<style>
	.picker {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.search {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	input {
		font: inherit;
		padding: 0.6rem 0.75rem;
		border: 1px solid #999;
		border-radius: 0.5rem;
	}

	.results {
		margin: 0;
		padding: 0;
		list-style: none;
		border: 1px solid #ccc;
		border-radius: 0.5rem;
		overflow: hidden;
	}

	.results li + li {
		border-top: 1px solid #eee;
	}

	.results button {
		width: 100%;
		padding: 0.6rem 0.75rem;
		border: none;
		background: white;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.results button:hover,
	.results button:focus-visible {
		background: #eef6f9;
	}

	.map-box {
		position: relative;
		height: 280px;
		border-radius: 0.5rem;
		overflow: hidden;
	}

	.map {
		height: 100%;
		isolation: isolate;
	}

	.here {
		position: absolute;
		right: 0.5rem;
		bottom: 1.75rem;
		z-index: 1;
		padding: 0.45rem 0.8rem;
		border: none;
		border-radius: 999px;
		background: white;
		color: var(--color-primary);
		font: inherit;
		font-size: 0.9rem;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.3);
		cursor: pointer;
	}

	.hint,
	.status,
	.error {
		margin: 0;
		font-size: 0.9rem;
	}

	.hint {
		color: var(--color-muted);
	}

	.error {
		color: var(--color-error);
	}

	.map :global(.picker-marker) {
		background: none;
		border: none;
	}

	.map :global(.picker-pin) {
		display: block;
		width: 30px;
		height: 30px;
		border: 4px solid white;
		border-radius: 50% 50% 50% 0;
		transform: rotate(-45deg);
		background: var(--color-primary);
		box-shadow: 0 1px 5px rgb(0 0 0 / 0.5);
	}
</style>
