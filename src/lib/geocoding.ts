/**
 * Address search and reverse geocoding with the IGN Géoplateforme
 * (it replaced api-adresse.data.gouv.fr, deprecated since January 2026).
 * Free, no API key, callable from the browser. Docs: https://geoservices.ign.fr/documentation/services/services-geoplateforme/geocodage
 */
import { isInZone, ZONE_CENTER, type LatLng } from './zone.ts';

export const GEOCODING_URL = 'https://data.geopf.fr/geocodage';
/** The API refuses shorter queries. */
export const MIN_QUERY_LENGTH = 3;

export type GeocodingResult = {
	/** Text shown in the list of results, and stored as the place address. */
	label: string;
	/** Name of a point of interest ("Musée Fabre"); null for a plain address. */
	name: string | null;
	kind: 'address' | 'poi';
	lat: number;
	lng: number;
};

type Options = { fetch?: typeof fetch; signal?: AbortSignal };

/** The API returns either single values or arrays depending on the index: keep the first. */
function first(value: unknown): string | null {
	const item: unknown = Array.isArray(value) ? value[0] : value;
	return typeof item === 'string' && item.trim() ? item.trim() : null;
}

/** Turns the GeoJSON answer of the API into results; ignores anything malformed. */
export function parseFeatures(json: unknown): GeocodingResult[] {
	const features = (json as { features?: unknown })?.features;
	if (!Array.isArray(features)) return [];

	const results: GeocodingResult[] = [];
	for (const feature of features as {
		geometry?: { coordinates?: unknown };
		properties?: Record<string, unknown>;
	}[]) {
		const coordinates = feature?.geometry?.coordinates;
		const properties = feature?.properties ?? {};
		if (!Array.isArray(coordinates) || coordinates.length < 2) continue;
		const [lng, lat] = coordinates as unknown[];
		if (typeof lat !== 'number' || typeof lng !== 'number') continue;

		if (properties._type === 'poi') {
			const name = first(properties.toponym) ?? first(properties.name);
			if (!name) continue;
			const city = first(properties.city);
			results.push({ kind: 'poi', name, label: city ? `${name}, ${city}` : name, lat, lng });
		} else {
			const label = first(properties.label);
			if (!label) continue;
			results.push({ kind: 'address', name: null, label, lat, lng });
		}
	}
	return results;
}

/** Addresses and named places matching `query`, inside the zone only (closest to Montpellier first). */
export async function searchPlaces(
	query: string,
	{ fetch: fetchFn = fetch, signal }: Options = {}
): Promise<GeocodingResult[]> {
	const q = query.trim();
	if (q.length < MIN_QUERY_LENGTH) return [];

	const params = new URLSearchParams({
		q,
		index: 'address,poi',
		limit: '15',
		lat: String(ZONE_CENTER.lat),
		lon: String(ZONE_CENTER.lng)
	});
	const response = await fetchFn(`${GEOCODING_URL}/search?${params}`, { signal });
	if (!response.ok) throw new Error(`Géocodage indisponible (${response.status})`);

	return parseFeatures(await response.json())
		.filter((result) => isInZone(result))
		.slice(0, 6);
}

/** Address of the point, or null if the API knows none nearby. */
export async function reverseGeocode(
	{ lat, lng }: LatLng,
	{ fetch: fetchFn = fetch, signal }: Options = {}
): Promise<string | null> {
	const params = new URLSearchParams({
		lat: String(lat),
		lon: String(lng),
		index: 'address',
		limit: '1'
	});
	const response = await fetchFn(`${GEOCODING_URL}/reverse?${params}`, { signal });
	if (!response.ok) throw new Error(`Géocodage indisponible (${response.status})`);

	return parseFeatures(await response.json())[0]?.label ?? null;
}
