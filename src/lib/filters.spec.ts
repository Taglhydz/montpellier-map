import { describe, expect, it } from 'vitest';
import {
	applyFilters,
	countActiveFilters,
	DEFAULT_FILTERS,
	filtersToParams,
	normalize,
	parseFilters,
	type Filters
} from './filters.ts';
import type { MapPlace } from './map/types.ts';

function place(id: number, name: string, extra: Partial<MapPlace> = {}): MapPlace {
	return {
		id,
		name,
		lat: 43.6,
		lng: 3.88,
		address: null,
		category: { id: 1, name: 'Restaurant', icon: '🍽️', color: '#e4572e' },
		visitCount: 0,
		averageRating: null,
		lastVisit: null,
		...extra
	};
}

const museum = { id: 7, name: 'Musée', icon: '🏛️', color: '#5c6bc0' };
const beach = { id: 5, name: 'Plage', icon: '🏖️', color: '#f2a541' };

const places = [
	place(1, 'Musée Fabre', {
		category: museum,
		visitCount: 2,
		averageRating: 9,
		lastVisit: '2026-10-01',
		address: '39 Boulevard Bonne Nouvelle 34000 Montpellier'
	}),
	place(2, 'Plage du Grand Travers', { category: beach }),
	place(3, 'Le Petit Jardin', { visitCount: 1, averageRating: 6, lastVisit: '2026-11-20' }),
	place(4, 'Café de la Mer', { visitCount: 1, lastVisit: '2026-09-05' })
];

const names = (list: MapPlace[]) => list.map((p) => p.name);
const filter = (changes: Partial<Filters>) =>
	names(applyFilters(places, { ...DEFAULT_FILTERS, ...changes }));

describe('parseFilters / filtersToParams', () => {
	it('reads every filter from the URL', () => {
		const params = new URLSearchParams(
			'q=+plage+&categorie=5&categorie=7&statut=a-visiter&note=4&tri=nom'
		);
		expect(parseFilters(params)).toEqual({
			q: 'plage',
			categories: [5, 7],
			status: 'to-visit',
			minStars: 4,
			sort: 'name'
		});
	});

	it('falls back to the defaults for invalid values', () => {
		const params = new URLSearchParams('categorie=abc&categorie=-1&statut=x&note=9&tri=x');
		expect(parseFilters(params)).toEqual(DEFAULT_FILTERS);
	});

	it('writes back the same URL, without the defaults', () => {
		const url = 'q=plage&categorie=5&statut=visite&note=3&tri=note';
		expect(filtersToParams(parseFilters(new URLSearchParams(url))).toString()).toBe(url);
		expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('');
	});

	it('counts the active filters', () => {
		expect(countActiveFilters(DEFAULT_FILTERS)).toBe(0);
		expect(
			countActiveFilters({ ...DEFAULT_FILTERS, categories: [1, 2], minStars: 3, q: 'x' })
		).toBe(2);
	});
});

describe('applyFilters', () => {
	it('sorts by most recent visit by default, never visited last', () => {
		expect(filter({})).toEqual([
			'Le Petit Jardin',
			'Musée Fabre',
			'Café de la Mer',
			'Plage du Grand Travers'
		]);
	});

	it('sorts by rating (not rated last) or by name', () => {
		expect(filter({ sort: 'rating' })).toEqual([
			'Musée Fabre',
			'Le Petit Jardin',
			'Café de la Mer',
			'Plage du Grand Travers'
		]);
		expect(filter({ sort: 'name' })).toEqual([
			'Café de la Mer',
			'Le Petit Jardin',
			'Musée Fabre',
			'Plage du Grand Travers'
		]);
	});

	it('filters by category', () => {
		expect(filter({ categories: [5, 7], sort: 'name' })).toEqual([
			'Musée Fabre',
			'Plage du Grand Travers'
		]);
	});

	it('filters by status', () => {
		expect(filter({ status: 'to-visit' })).toEqual(['Plage du Grand Travers']);
		expect(filter({ status: 'visited', sort: 'name' })).toHaveLength(3);
	});

	it('filters by minimum average rating, unrated places excluded', () => {
		expect(filter({ minStars: 3 })).toEqual(['Le Petit Jardin', 'Musée Fabre']);
		expect(filter({ minStars: 4 })).toEqual(['Musée Fabre']);
	});

	it('searches the name, address and category, without accents or case', () => {
		expect(filter({ q: 'MUSEE' })).toEqual(['Musée Fabre']);
		expect(filter({ q: 'bonne nouvelle' })).toEqual(['Musée Fabre']);
		expect(filter({ q: 'plage' })).toEqual(['Plage du Grand Travers']);
		expect(filter({ q: 'jardin petit' })).toEqual(['Le Petit Jardin']);
		expect(filter({ q: 'zoo' })).toEqual([]);
	});

	it('does not change the original list', () => {
		const copy = [...places];
		applyFilters(places, { ...DEFAULT_FILTERS, sort: 'name' });
		expect(places).toEqual(copy);
	});
});

describe('normalize', () => {
	it('removes accents and case', () => {
		expect(normalize('Évêché à Mèze')).toBe('eveche a meze');
	});
});
