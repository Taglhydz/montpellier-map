<script lang="ts">
	import 'leaflet/dist/leaflet.css';
	import 'leaflet.markercluster/dist/MarkerCluster.css';
	import { resolve } from '$app/paths';
	import type { LayerGroup, Map as LeafletMap, MarkerClusterGroup } from 'leaflet';
	import { onMount } from 'svelte';
	import { DEFAULT_ZOOM, FIT_MAX_ZOOM, LOCATE_ZOOM, OSM_TILE_URL } from '../map/config.ts';
	import {
		createClusterLayer,
		createZoneMap,
		getCurrentPosition,
		loadLeaflet,
		placeIcon,
		type Leaflet
	} from '../map/leaflet.ts';
	import { isVisited } from '../map/markers.ts';
	import type { MapPlace } from '../map/types.ts';
	import { isInZone, ZONE_CENTER } from '../zone.ts';

	type Props = {
		places: MapPlace[];
		/** Show the "Voir la fiche" link in popups (useless on the page of the place itself). */
		linkToPlaces?: boolean;
		/** Overridable for tests, which must not download real tiles. */
		tileUrl?: string;
	};

	let { places, linkToPlaces = true, tileUrl = OSM_TILE_URL }: Props = $props();

	let container: HTMLDivElement;
	// $state: once Leaflet is loaded, the $effect below re-runs and draws the markers.
	let L = $state<Leaflet>();
	let map = $state<LeafletMap>();
	let markersLayer: MarkerClusterGroup | undefined;
	let positionLayer: LayerGroup | undefined;

	let locating = $state(false);
	let message = $state<string | null>(null);

	onMount(() => {
		// Leaflet uses `window` as soon as it is imported: it can only be loaded in the browser,
		// so it is imported here (onMount never runs on the server) rather than at the top.
		let destroyed = false;
		let instance: LeafletMap | undefined;

		void loadLeaflet().then((leaflet) => {
			if (destroyed) return;

			instance = createZoneMap(leaflet, container, {
				tileUrl,
				center: ZONE_CENTER,
				zoom: DEFAULT_ZOOM
			});
			// First view: all the places if there are some, otherwise the zone.
			if (places.length > 0) {
				instance.fitBounds(
					places.map((place): [number, number] => [place.lat, place.lng]),
					{ padding: [48, 48], maxZoom: FIT_MAX_ZOOM, animate: false }
				);
			}

			markersLayer = createClusterLayer(leaflet).addTo(instance);
			positionLayer = leaflet.layerGroup().addTo(instance);
			L = leaflet;
			map = instance;
		});

		// Returned function = cleanup, run when the component is removed from the page.
		return () => {
			destroyed = true;
			instance?.remove();
		};
	});

	// Redraws the markers whenever `places` changes (or once Leaflet is ready).
	$effect(() => {
		if (!L || !map || !markersLayer) return;
		markersLayer.clearLayers();
		// addLayers (plural) lets the cluster layer compute the groups once for all the markers.
		markersLayer.addLayers(
			places.map((place) =>
				L!
					.marker([place.lat, place.lng], {
						icon: placeIcon(L!, place),
						title: place.name,
						alt: place.name
					})
					.bindPopup(() => popupContent(place))
			)
		);
	});

	/** Popup built with DOM nodes and textContent: a place name can never inject HTML. */
	function popupContent(place: MapPlace): HTMLElement {
		const root = document.createElement('div');
		root.className = 'place-popup';

		const name = document.createElement('strong');
		name.textContent = place.name;

		const details = document.createElement('span');
		const status = isVisited(place) ? `visité ${place.visitCount} fois` : 'à visiter';
		details.textContent = `${place.category.icon} ${place.category.name} · ${status}`;
		root.append(name, details);

		if (linkToPlaces) {
			const link = document.createElement('a');
			link.href = resolve('/places/[id=integer]', { id: place.id });
			link.textContent = 'Voir la fiche';
			root.append(link);
		}
		return root;
	}

	// Hides the message after 4 s; the cleanup cancels the timer if a new message comes first.
	$effect(() => {
		if (!message) return;
		const timer = setTimeout(() => (message = null), 4000);
		return () => clearTimeout(timer);
	});

	async function locate() {
		locating = true;
		const result = await getCurrentPosition();
		locating = false;

		if (!result.ok) {
			message = result.message;
			return;
		}
		if (!L || !map || !positionLayer) return;

		positionLayer.clearLayers();
		positionLayer
			.addLayer(
				L.circle(result.position, { radius: result.accuracy, className: 'position-accuracy' })
			)
			.addLayer(L.circleMarker(result.position, { radius: 8, className: 'position-dot' }));

		if (isInZone(result.position)) {
			map.setView(result.position, Math.max(map.getZoom(), LOCATE_ZOOM));
		} else {
			message = 'Tu es en dehors de la zone de la carte.';
		}
	}
</script>

<div class="map-wrapper">
	<div class="map" bind:this={container}></div>

	<button class="locate" onclick={locate} disabled={locating} aria-label="Me localiser">
		{locating ? '…' : '◎'}
	</button>

	{#if message}
		<p class="message" role="status">{message}</p>
	{/if}
</div>

<style>
	.map-wrapper {
		position: relative;
		height: 100%;
	}

	.map {
		height: 100%;
		/* Leaflet panes use z-index up to 1000: keep them inside this box. */
		isolation: isolate;
	}

	.locate {
		position: absolute;
		right: 1rem;
		bottom: calc(1.5rem + env(safe-area-inset-bottom));
		z-index: 1;
		width: 3rem;
		height: 3rem;
		border: none;
		border-radius: 50%;
		background: white;
		color: var(--color-primary);
		font-size: 1.5rem;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.3);
		cursor: pointer;
	}

	.message {
		position: absolute;
		left: 50%;
		bottom: calc(5.5rem + env(safe-area-inset-bottom));
		z-index: 1;
		transform: translateX(-50%);
		margin: 0;
		padding: 0.6rem 1rem;
		border-radius: 0.5rem;
		background: rgb(0 0 0 / 0.8);
		color: white;
		text-align: center;
		width: max-content;
		max-width: calc(100% - 2rem);
	}

	/* Elements created by Leaflet are unknown to Svelte: :global() lets this CSS reach them. */
	.map :global(.place-marker) {
		background: none;
		border: none;
	}

	.map :global(.pin) {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border: 3px solid var(--pin-color);
		border-radius: 50% 50% 50% 0;
		transform: rotate(-45deg);
		background: white;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.4);
	}

	.map :global(.pin[data-status='visited']) {
		background: var(--pin-color);
	}

	.map :global(.pin-icon) {
		transform: rotate(45deg);
		font-size: 18px;
		line-height: 1;
	}

	.map :global(.cluster-marker) {
		background: none;
		border: none;
	}

	.map :global(.cluster) {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 3px solid white;
		border-radius: 50%;
		background: var(--color-primary);
		color: white;
		font-weight: 700;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.4);
	}

	.map :global(.place-popup) {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.map :global(.position-dot) {
		fill: #1a73e8;
		fill-opacity: 1;
		stroke: white;
		stroke-width: 3;
	}

	.map :global(.position-accuracy) {
		fill: #1a73e8;
		fill-opacity: 0.12;
		stroke: #1a73e8;
		stroke-opacity: 0.3;
		stroke-width: 1;
	}
</style>
