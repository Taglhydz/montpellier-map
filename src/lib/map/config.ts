import { ZONE } from '../zone.ts';

export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
/** Required by the OpenStreetMap tile usage policy. */
export const OSM_ATTRIBUTION =
	'&copy; <a href="https://www.openstreetmap.org/copyright">les contributeurs OpenStreetMap</a>';

/** Zoom 10 shows the whole zone on a phone; 19 is the most detailed OSM level. */
export const MIN_ZOOM = 10;
export const MAX_ZOOM = 19;
/** Zoom of the first view when there is no place yet: most of the zone on a phone. */
export const DEFAULT_ZOOM = 11;
/** Highest zoom when framing the places (so that a single place is not shown at street level). */
export const FIT_MAX_ZOOM = 15;
/** Zoom used when centering on the user's position. */
export const LOCATE_ZOOM = 16;

/** [[south, west], [north, east]], the format Leaflet expects. */
export type Bounds = [[number, number], [number, number]];

/** The zone itself, as a rectangle. */
export const ZONE_BOUNDS: Bounds = [
	[ZONE.south, ZONE.west],
	[ZONE.north, ZONE.east]
];

/**
 * How far the map can be dragged: the zone plus a small margin,
 * so that places on the edge of the zone are not stuck against the side of the screen.
 */
export function panBounds(margin = 0.05): Bounds {
	return [
		[ZONE.south - margin, ZONE.west - margin],
		[ZONE.north + margin, ZONE.east + margin]
	];
}
