import { describe, expect, it, vi } from 'vitest';
import { parseFeatures, reverseGeocode, searchPlaces } from './geocoding.ts';

/** Trimmed-down copies of real answers of data.geopf.fr. */
const comedie = {
	type: 'Feature',
	geometry: { type: 'Point', coordinates: [3.879587, 43.60847] },
	properties: { _type: 'address', label: 'Place de la Comédie 34000 Montpellier', type: 'street' }
};
const zoo = {
	type: 'Feature',
	geometry: { type: 'Point', coordinates: [3.879648, 43.642038] },
	properties: {
		_type: 'poi',
		toponym: 'Parc Zoologique de Lunaret',
		name: ['Parc Zoologique de Lunaret'],
		city: ['Montpellier']
	}
};
const lunery = {
	type: 'Feature',
	geometry: { type: 'Point', coordinates: [2.23504, 46.911794] },
	properties: { _type: 'address', label: 'Lunerette 18400 Lunery' }
};

function fakeFetch(body: unknown, status = 200) {
	return vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })));
}

describe('parseFeatures', () => {
	it('reads addresses and points of interest', () => {
		expect(parseFeatures({ features: [comedie, zoo] })).toEqual([
			{
				kind: 'address',
				name: null,
				label: 'Place de la Comédie 34000 Montpellier',
				lat: 43.60847,
				lng: 3.879587
			},
			{
				kind: 'poi',
				name: 'Parc Zoologique de Lunaret',
				label: 'Parc Zoologique de Lunaret, Montpellier',
				lat: 43.642038,
				lng: 3.879648
			}
		]);
	});

	it.each([
		null,
		{},
		{ features: 'x' },
		{ features: [{}, { geometry: { coordinates: ['a', 1] } }] }
	])('ignores a malformed answer: %j', (json) => {
		expect(parseFeatures(json)).toEqual([]);
	});
});

describe('searchPlaces', () => {
	it('does not call the API for less than 3 characters', async () => {
		const fetch = fakeFetch({ features: [] });
		expect(await searchPlaces('mu', { fetch })).toEqual([]);
		expect(fetch).not.toHaveBeenCalled();
	});

	it('searches addresses and places near Montpellier', async () => {
		const fetch = fakeFetch({ features: [] });
		await searchPlaces('  lunaret ', { fetch });

		const url = new URL(fetch.mock.calls[0][0] as string);
		expect(url.origin + url.pathname).toBe('https://data.geopf.fr/geocodage/search');
		expect(url.searchParams.get('q')).toBe('lunaret');
		expect(url.searchParams.get('index')).toBe('address,poi');
		expect(url.searchParams.get('lat')).toMatch(/^43\.6/);
	});

	it('keeps only the results inside the zone', async () => {
		const fetch = fakeFetch({ features: [zoo, lunery, comedie] });
		const results = await searchPlaces('lunaret', { fetch });
		expect(results.map((r) => r.label)).toEqual([
			'Parc Zoologique de Lunaret, Montpellier',
			'Place de la Comédie 34000 Montpellier'
		]);
	});

	it('fails clearly when the API is down', async () => {
		await expect(searchPlaces('lunaret', { fetch: fakeFetch({}, 503) })).rejects.toThrow(
			/indisponible \(503\)/
		);
	});
});

describe('reverseGeocode', () => {
	it('returns the label of the nearest address', async () => {
		const fetch = fakeFetch({ features: [comedie] });
		expect(await reverseGeocode({ lat: 43.6085, lng: 3.8797 }, { fetch })).toBe(
			'Place de la Comédie 34000 Montpellier'
		);
		const url = new URL(fetch.mock.calls[0][0] as string);
		expect(url.pathname).toBe('/geocodage/reverse');
		expect(url.searchParams.get('lon')).toBe('3.8797');
	});

	it('returns null when no address is known nearby', async () => {
		expect(
			await reverseGeocode({ lat: 43.6, lng: 3.9 }, { fetch: fakeFetch({ features: [] }) })
		).toBeNull();
	});
});
