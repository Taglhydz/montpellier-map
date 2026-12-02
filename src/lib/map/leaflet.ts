/**
 * Leaflet helpers shared by the map components. Browser only: call them from onMount.
 */
import type { DivIcon, Map as LeafletMap } from 'leaflet';
import type { LatLng } from '../zone.ts';
import { MAX_ZOOM, MIN_ZOOM, OSM_ATTRIBUTION, panBounds } from './config.ts';
import { markerHtml } from './markers.ts';
import type { MapPlace } from './types.ts';

export type Leaflet = typeof import('leaflet');

/**
 * Leaflet uses `window` as soon as it is imported, so it is loaded on demand, with the
 * clustering plugin. That plugin is an old-style script that extends the global `L` object:
 * Leaflet must be exposed as `window.L` before it is loaded.
 */
export async function loadLeaflet(): Promise<Leaflet> {
	const L = (await import('leaflet')).default;
	(globalThis as { L?: Leaflet }).L = L;
	await import('leaflet.markercluster');
	return L;
}

/**
 * A layer that groups nearby markers into a bubble showing their count; zooming in splits it.
 * From zoom 16 (street level), every place has its own marker.
 */
export function createClusterLayer(L: Leaflet) {
	return L.markerClusterGroup({
		maxClusterRadius: 45,
		disableClusteringAtZoom: 16,
		showCoverageOnHover: false,
		spiderfyOnMaxZoom: false,
		iconCreateFunction: (cluster) =>
			L.divIcon({
				html: `<span class="cluster">${cluster.getChildCount()}</span>`,
				className: 'cluster-marker',
				iconSize: [40, 40]
			})
	});
}

/** A map limited to the zone, with the OpenStreetMap tiles and their attribution. */
export function createZoneMap(
	L: Leaflet,
	container: HTMLElement,
	{ tileUrl, center, zoom }: { tileUrl: string; center: LatLng; zoom: number }
): LeafletMap {
	const map = L.map(container, {
		maxBounds: panBounds(),
		maxBoundsViscosity: 1,
		minZoom: MIN_ZOOM,
		maxZoom: MAX_ZOOM
	}).setView(center, zoom);

	map.attributionControl.setPrefix(false);
	L.tileLayer(tileUrl, { maxZoom: MAX_ZOOM, attribution: OSM_ATTRIBUTION }).addTo(map);
	return map;
}

/** Icon of a place marker: a pin in the category color with its emoji. */
export function placeIcon(L: Leaflet, place: MapPlace): DivIcon {
	return L.divIcon({
		html: markerHtml(place),
		className: 'place-marker',
		iconSize: [36, 44],
		iconAnchor: [18, 42],
		popupAnchor: [0, -38]
	});
}

export type PositionResult =
	{ ok: true; position: LatLng; accuracy: number } | { ok: false; message: string };

/** The user's position, with an error message in French when it cannot be obtained. */
export function getCurrentPosition(): Promise<PositionResult> {
	return new Promise((resolve) => {
		if (!navigator.geolocation) {
			resolve({ ok: false, message: 'Ton navigateur ne donne pas accès à la position.' });
			return;
		}
		navigator.geolocation.getCurrentPosition(
			({ coords }) =>
				resolve({
					ok: true,
					position: { lat: coords.latitude, lng: coords.longitude },
					accuracy: coords.accuracy
				}),
			(error) =>
				resolve({
					ok: false,
					message:
						error.code === error.PERMISSION_DENIED
							? 'Autorise la localisation pour te situer sur la carte.'
							: 'Position introuvable pour le moment.'
				}),
			{ enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
		);
	});
}
