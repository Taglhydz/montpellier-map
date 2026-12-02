import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LocationPicker from './LocationPicker.svelte';

const BLANK_TILE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const zoo = {
	geometry: { coordinates: [3.879648, 43.642038] },
	properties: { _type: 'poi', toponym: 'Parc Zoologique de Lunaret', city: ['Montpellier'] }
};
const street = {
	geometry: { coordinates: [3.881008, 43.617882] },
	properties: { _type: 'address', label: 'Rue Lunaret 34090 Montpellier' }
};
const comedie = {
	geometry: { coordinates: [3.879587, 43.60847] },
	properties: { _type: 'address', label: 'Place de la Comédie 34000 Montpellier' }
};

/** Fake Géoplateforme: /search answers the zoo and a street, /reverse answers La Comédie. */
const fetchMock = vi.fn((url: string) => {
	const features = url.includes('/search') ? [zoo, street] : [comedie];
	return Promise.resolve(new Response(JSON.stringify({ features })));
});

function mockPosition(latitude: number, longitude: number) {
	vi.spyOn(navigator.geolocation, 'getCurrentPosition').mockImplementation((success) =>
		success({ coords: { latitude, longitude, accuracy: 15 } } as GeolocationPosition)
	);
}

function renderPicker(props: { onpoi?: (name: string) => void } = {}) {
	const target = document.createElement('div');
	target.style.cssText = 'width: 400px;';
	target.dataset.testPicker = '';
	document.body.append(target);
	return render(LocationPicker, { target, props: { ...props, tileUrl: BLANK_TILE } });
}

beforeEach(() => {
	vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	fetchMock.mockClear();
	document.querySelectorAll('[data-test-picker]').forEach((box) => box.remove());
});

describe('LocationPicker', () => {
	it('starts without a chosen location', async () => {
		await renderPicker();

		await expect.element(page.getByText('Aucun emplacement choisi.')).toBeInTheDocument();
	});

	it('searches as you type and lists addresses and named places', async () => {
		await renderPicker();

		await userEvent.fill(page.getByLabelText('Rechercher une adresse ou un lieu'), 'lunaret');

		await expect
			.element(page.getByRole('button', { name: /Parc Zoologique de Lunaret, Montpellier/ }))
			.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: /Rue Lunaret 34090 Montpellier/ }))
			.toBeInTheDocument();
	});

	it('uses the address of an address result directly', async () => {
		await renderPicker();
		await userEvent.fill(page.getByLabelText('Rechercher une adresse ou un lieu'), 'lunaret');

		await page.getByRole('button', { name: /Rue Lunaret/ }).click();

		await expect
			.element(page.getByText('Emplacement choisi : Rue Lunaret 34090 Montpellier.'))
			.toBeInTheDocument();
		expect(fetchMock.mock.calls.some(([url]) => url.includes('/reverse'))).toBe(false);
	});

	it('gives the name of a named place and looks up its address', async () => {
		const onpoi = vi.fn();
		await renderPicker({ onpoi });
		await userEvent.fill(page.getByLabelText('Rechercher une adresse ou un lieu'), 'lunaret');

		await page.getByRole('button', { name: /Parc Zoologique/ }).click();

		expect(onpoi).toHaveBeenCalledWith('Parc Zoologique de Lunaret');
		await expect
			.element(page.getByText('Emplacement choisi : Place de la Comédie 34000 Montpellier.'))
			.toBeInTheDocument();
	});

	it('places the point on the map where it is tapped', async () => {
		const screen = await renderPicker();
		await expect.poll(() => screen.container.querySelector('.leaflet-container')).toBeTruthy();

		await userEvent.click(screen.container.querySelector('.leaflet-container')!);

		await expect.element(page.getByText(/^Emplacement choisi/)).toBeInTheDocument();
		await expect.poll(() => screen.container.querySelector('.picker-pin')).toBeTruthy();
	});

	it('uses the current position with "Je suis ici"', async () => {
		mockPosition(43.6085, 3.8797);
		await renderPicker();

		await page.getByRole('button', { name: '◎ Je suis ici' }).click();

		await expect
			.element(page.getByText('Emplacement choisi : Place de la Comédie 34000 Montpellier.'))
			.toBeInTheDocument();
	});

	it('refuses a position outside the zone', async () => {
		mockPosition(48.8566, 2.3522);
		await renderPicker();

		await page.getByRole('button', { name: '◎ Je suis ici' }).click();

		await expect
			.element(page.getByText('Cet endroit est en dehors de la zone de la carte.'))
			.toBeInTheDocument();
		await expect.element(page.getByText('Aucun emplacement choisi.')).toBeInTheDocument();
	});
});
