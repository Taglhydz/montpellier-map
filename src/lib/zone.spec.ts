import { describe, expect, it } from 'vitest';
import { isInZone, ZONE, ZONE_CENTER } from './zone';

describe('isInZone', () => {
	it.each([
		['Place de la Comédie', { lat: 43.6085, lng: 3.8797 }],
		['Palavas-les-Flots beach', { lat: 43.5275, lng: 3.9295 }],
		['zone center', ZONE_CENTER]
	])('accepts %s', (_name, point) => {
		expect(isInZone(point)).toBe(true);
	});

	it.each([
		['Nîmes', { lat: 43.8367, lng: 4.3601 }],
		['Sète', { lat: 43.4028, lng: 3.6928 }],
		['Paris', { lat: 48.8566, lng: 2.3522 }]
	])('rejects %s', (_name, point) => {
		expect(isInZone(point)).toBe(false);
	});

	it('includes the edges of the zone', () => {
		expect(isInZone({ lat: ZONE.south, lng: ZONE.west })).toBe(true);
		expect(isInZone({ lat: ZONE.north, lng: ZONE.east })).toBe(true);
	});

	it('rejects a point just outside an edge', () => {
		expect(isInZone({ lat: ZONE.north + 0.0001, lng: ZONE_CENTER.lng })).toBe(false);
	});
});
