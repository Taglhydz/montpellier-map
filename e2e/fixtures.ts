import AxeBuilder from '@axe-core/playwright';
import { test as base, type Page } from '@playwright/test';

/** Trimmed-down answers of the IGN geocoding API (the tests never call the real one). */
const MUSEUM = {
	type: 'Feature',
	geometry: { type: 'Point', coordinates: [3.879989, 43.611606] },
	properties: { _type: 'poi', toponym: 'Musée Fabre', city: ['Montpellier'] }
};
const BOULEVARD = {
	type: 'Feature',
	geometry: { type: 'Point', coordinates: [3.8811, 43.6117] },
	properties: { _type: 'address', label: '39 Boulevard Bonne Nouvelle 34000 Montpellier' }
};

async function fakeGeocoding(page: Page) {
	await page.route('https://data.geopf.fr/geocodage/**', (route) => {
		const isSearch = route.request().url().includes('/search');
		return route.fulfill({
			contentType: 'application/json',
			body: JSON.stringify({ features: isSearch ? [MUSEUM, BOULEVARD] : [BOULEVARD] })
		});
	});
	// Map tiles: a transparent image, so the tests do not depend on (nor load) OpenStreetMap.
	await page.route('https://tile.openstreetmap.org/**', (route) =>
		route.fulfill({
			contentType: 'image/gif',
			body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')
		})
	);
}

/** `page` with the external services replaced by fakes. */
export const test = base.extend({
	page: async ({ page }, use) => {
		await fakeGeocoding(page);
		await use(page);
	}
});

export { expect } from '@playwright/test';

/**
 * Automatic accessibility check (axe-core, WCAG 2.1 A and AA rules) of every screen.
 * It finds what a machine can see (contrast, labels, roles…); it does not replace
 * trying the app with the keyboard and a screen reader.
 */
export async function violations(page: Page) {
	const results = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
		// The map tiles and the Leaflet controls are a third-party widget.
		.exclude('.leaflet-container')
		.analyze();
	return results.violations.map(
		(v) =>
			`${v.id} (${v.impact}) : ${v.help} — ${v.nodes.map((n) => `${n.target.join(' ')} ${n.failureSummary ?? ''}`).join(' | ')}`
	);
}
