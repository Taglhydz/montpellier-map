import { describe, expect, it } from 'vitest';
import { isInZone } from '../zone.ts';
import { panBounds, ZONE_BOUNDS } from './config.ts';
import { escapeHtml, isVisited, markerHtml, safeColor } from './markers.ts';
import type { MapPlace } from './types.ts';

const place: MapPlace = {
	id: 1,
	name: 'Le Petit Jardin',
	lat: 43.61,
	lng: 3.87,
	address: null,
	category: { id: 1, name: 'Restaurant', icon: '🍽️', color: '#e4572e' },
	visitCount: 0,
	averageRating: null,
	lastVisit: null
};

describe('escapeHtml', () => {
	it('neutralizes HTML special characters', () => {
		expect(escapeHtml(`<img src=x onerror="alert('!')">&`)).toBe(
			'&lt;img src=x onerror=&quot;alert(&#39;!&#39;)&quot;&gt;&amp;'
		);
	});

	it('leaves normal text and emojis untouched', () => {
		expect(escapeHtml('Café 🍽️')).toBe('Café 🍽️');
	});
});

describe('safeColor', () => {
	it('keeps a #rrggbb color', () => {
		expect(safeColor('#E4572E')).toBe('#E4572E');
	});

	it.each(['red', '#fff', 'url(x)', '#e4572e; background: red'])('replaces %s', (color) => {
		expect(safeColor(color)).toBe('#607d8b');
	});
});

describe('markerHtml', () => {
	it('marks a place without visits as "to visit"', () => {
		expect(isVisited(place)).toBe(false);
		expect(markerHtml(place)).toContain('data-status="to-visit"');
	});

	it('marks a place with visits as "visited"', () => {
		expect(markerHtml({ ...place, visitCount: 2 })).toContain('data-status="visited"');
	});

	it('uses the category color and emoji', () => {
		const html = markerHtml(place);
		expect(html).toContain('--pin-color: #e4572e');
		expect(html).toContain('🍽️');
	});

	it('escapes the category icon', () => {
		const html = markerHtml({ ...place, category: { ...place.category, icon: '<b>x</b>' } });
		expect(html).not.toContain('<b>');
	});
});

describe('map bounds', () => {
	it('the pan bounds contain the whole zone', () => {
		const [[south, west], [north, east]] = panBounds();
		const [[zoneSouth, zoneWest], [zoneNorth, zoneEast]] = ZONE_BOUNDS;
		expect(south).toBeLessThan(zoneSouth);
		expect(west).toBeLessThan(zoneWest);
		expect(north).toBeGreaterThan(zoneNorth);
		expect(east).toBeGreaterThan(zoneEast);
	});

	it('the zone corners are inside the zone', () => {
		const [[south, west], [north, east]] = ZONE_BOUNDS;
		expect(isInZone({ lat: south, lng: west })).toBe(true);
		expect(isInZone({ lat: north, lng: east })).toBe(true);
	});
});
