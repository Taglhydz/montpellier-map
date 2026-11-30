/**
 * Geographic area covered by the app: Montpellier Métropole + Palavas-les-Flots.
 * Palavas is not part of the Métropole, so we filter on a bounding box rather than on towns.
 */
export const ZONE = {
	south: 43.5,
	north: 43.76,
	west: 3.69,
	east: 4.08
} as const;

export type LatLng = { lat: number; lng: number };

/** Center of the zone, used as the default map position. */
export const ZONE_CENTER: LatLng = {
	lat: (ZONE.south + ZONE.north) / 2,
	lng: (ZONE.west + ZONE.east) / 2
};

/** Whether a point lies inside the zone (edges included). */
export function isInZone({ lat, lng }: LatLng): boolean {
	return lat >= ZONE.south && lat <= ZONE.north && lng >= ZONE.west && lng <= ZONE.east;
}
