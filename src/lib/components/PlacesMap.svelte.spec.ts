import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { MapPlace } from '../map/types.ts';
import PlacesMap from './PlacesMap.svelte';

/** 1×1 transparent GIF: the tests never download real map tiles. */
const BLANK_TILE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const places: MapPlace[] = [
	{
		id: 1,
		name: 'Musée Fabre',
		lat: 43.6118,
		lng: 3.8826,
		address: null,
		category: { id: 7, name: 'Musée', icon: '🏛️', color: '#5c6bc0' },
		visitCount: 2,
		averageRating: 8,
		lastVisit: '2026-11-20'
	},
	{
		id: 2,
		name: '<img src=x onerror="window.hacked = true">',
		lat: 43.5275,
		lng: 3.9295,
		address: null,
		category: { id: 5, name: 'Plage', icon: '🏖️', color: '#f2a541' },
		visitCount: 0,
		averageRating: null,
		lastVisit: null
	}
];

/** Leaflet needs a sized box: an empty test page would give the map a height of 0. */
function renderMap(list = places) {
	const target = document.createElement('div');
	target.style.cssText = 'width: 400px; height: 600px;';
	target.dataset.testMap = '';
	document.body.append(target);
	return render(PlacesMap, { target, props: { places: list, tileUrl: BLANK_TILE } });
}

afterEach(() => {
	vi.restoreAllMocks();
	document.querySelectorAll('[data-test-map]').forEach((box) => box.remove());
});

describe('PlacesMap', () => {
	it('shows one marker per place, filled when visited', async () => {
		const screen = await renderMap();

		await expect.poll(() => screen.container.querySelectorAll('.pin').length).toBe(2);
		const statusOf = (title: string) =>
			screen.container.querySelector<HTMLElement>(`[title="${CSS.escape(title)}"] .pin`)?.dataset
				.status;
		expect(statusOf('Musée Fabre')).toBe('visited');
		expect(statusOf(places[1].name)).toBe('to-visit');
	});

	it('groups places that are very close into a bubble with their count', async () => {
		const close = [0, 1, 2].map((i) => ({
			...places[0],
			id: 10 + i,
			name: `Lieu ${i}`,
			lat: 43.6118 + i * 0.0002
		}));
		const screen = await renderMap([...close, places[1]]);

		await expect.poll(() => screen.container.querySelector('.cluster')?.textContent).toBe('3');
		// The place far away keeps its own marker.
		expect(screen.container.querySelectorAll('.pin')).toHaveLength(1);
	});

	it('credits OpenStreetMap', async () => {
		await renderMap([]);

		await expect.element(page.getByText('les contributeurs OpenStreetMap')).toBeInTheDocument();
	});

	it('opens a popup with the place details and a link to its page', async () => {
		await renderMap();

		await page.getByTitle('Musée Fabre').click();

		await expect.element(page.getByText('🏛️ Musée · visité 2 fois')).toBeInTheDocument();
		await expect
			.element(page.getByRole('link', { name: 'Voir la fiche' }))
			.toHaveAttribute('href', '/places/1');
	});

	it('shows a place name as text, never as HTML', async () => {
		await renderMap();

		await page.getByTitle(places[1].name).click();

		await expect.element(page.getByText(places[1].name)).toBeInTheDocument();
		expect((window as { hacked?: boolean }).hacked).toBeUndefined();
	});

	it('warns when the user is outside the zone', async () => {
		vi.spyOn(navigator.geolocation, 'getCurrentPosition').mockImplementation((success) =>
			success({
				coords: { latitude: 48.8566, longitude: 2.3522, accuracy: 20 }
			} as GeolocationPosition)
		);
		await renderMap([]);

		await page.getByRole('button', { name: 'Me localiser' }).click();

		await expect
			.element(page.getByText('Tu es en dehors de la zone de la carte.'))
			.toBeInTheDocument();
	});

	it('asks for permission when location is refused', async () => {
		vi.spyOn(navigator.geolocation, 'getCurrentPosition').mockImplementation((_success, error) =>
			error?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError)
		);
		await renderMap([]);

		await page.getByRole('button', { name: 'Me localiser' }).click();

		await expect
			.element(page.getByText('Autorise la localisation pour te situer sur la carte.'))
			.toBeInTheDocument();
	});
});
