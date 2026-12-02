<script lang="ts">
	import 'leaflet/dist/leaflet.css';
	import type { Circle, CircleMarker, LayerGroup, Map as LeafletMap } from 'leaflet';
	import { onMount } from 'svelte';
	import {
		DEFAULT_ZOOM,
		FIT_MAX_ZOOM,
		LOCATE_ZOOM,
		MAX_ZOOM,
		MIN_ZOOM,
		OSM_ATTRIBUTION,
		OSM_TILE_URL,
		panBounds
	} from '../map/config.ts';
	import { isVisited, markerHtml } from '../map/markers.ts';
	import type { MapPlace } from '../map/types.ts';
	import { isInZone, ZONE_CENTER } from '../zone.ts';

	type Props = {
		places: MapPlace[];
		/** Overridable for tests, which must not download real tiles. */
		tileUrl?: string;
	};

	let { places, tileUrl = OSM_TILE_URL }: Props = $props();

	type Leaflet = typeof import('leaflet');

	let container: HTMLDivElement;
	// $state: once Leaflet is loaded, the $effect below re-runs and draws the markers.
	let L = $state<Leaflet>();
	let map = $state<LeafletMap>();
	let markersLayer: LayerGroup | undefined;
	let positionLayer: LayerGroup | undefined;

	let locating = $state(false);
	let message = $state<string | null>(null);

	onMount(() => {
		// Leaflet uses `window` as soon as it is imported: it can only be loaded in the browser,
		// so it is imported here (onMount never runs on the server) rather than at the top.
		let destroyed = false;
		let instance: LeafletMap | undefined;

		void import('leaflet').then(({ default: leaflet }) => {
			if (destroyed) return;

			instance = leaflet.map(container, {
				maxBounds: panBounds(),
				maxBoundsViscosity: 1,
				minZoom: MIN_ZOOM,
				maxZoom: MAX_ZOOM
			});
			// First view: all the places if there are some, otherwise the zone.
			if (places.length > 0) {
				instance.fitBounds(
					places.map((place): [number, number] => [place.lat, place.lng]),
					{ padding: [48, 48], maxZoom: FIT_MAX_ZOOM }
				);
			} else {
				instance.setView(ZONE_CENTER, DEFAULT_ZOOM);
			}
			instance.attributionControl.setPrefix(false);
			leaflet
				.tileLayer(tileUrl, { maxZoom: MAX_ZOOM, attribution: OSM_ATTRIBUTION })
				.addTo(instance);

			markersLayer = leaflet.layerGroup().addTo(instance);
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

		for (const place of places) {
			const icon = L.divIcon({
				html: markerHtml(place),
				className: 'place-marker',
				iconSize: [36, 44],
				iconAnchor: [18, 42],
				popupAnchor: [0, -38]
			});
			L.marker([place.lat, place.lng], { icon, title: place.name, alt: place.name })
				.bindPopup(() => popupContent(place))
				.addTo(markersLayer);
		}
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

		const link = document.createElement('a');
		link.href = `/places/${place.id}`;
		link.textContent = 'Voir la fiche';

		root.append(name, details, link);
		return root;
	}

	function showMessage(text: string) {
		message = text;
	}

	// Hides the message after 4 s; the cleanup cancels the timer if a new message comes first.
	$effect(() => {
		if (!message) return;
		const timer = setTimeout(() => (message = null), 4000);
		return () => clearTimeout(timer);
	});

	function locate() {
		if (!navigator.geolocation) {
			showMessage('Ton navigateur ne donne pas accès à la position.');
			return;
		}

		locating = true;
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				locating = false;
				if (!L || !map || !positionLayer) return;

				const position = { lat: coords.latitude, lng: coords.longitude };
				positionLayer.clearLayers();
				const accuracy: Circle = L.circle(position, {
					radius: coords.accuracy,
					className: 'position-accuracy'
				});
				const dot: CircleMarker = L.circleMarker(position, {
					radius: 8,
					className: 'position-dot'
				});
				positionLayer.addLayer(accuracy).addLayer(dot);

				if (isInZone(position)) {
					map.setView(position, Math.max(map.getZoom(), LOCATE_ZOOM));
				} else {
					showMessage('Tu es en dehors de la zone de la carte.');
				}
			},
			(error) => {
				locating = false;
				showMessage(
					error.code === error.PERMISSION_DENIED
						? 'Autorise la localisation pour te situer sur la carte.'
						: 'Position introuvable pour le moment.'
				);
			},
			{ enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
		);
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
