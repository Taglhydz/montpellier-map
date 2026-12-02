import { expect, test, violations } from './fixtures.ts';

test.describe('logged out', () => {
	test.use({ storageState: { cookies: [], origins: [] } });

	test('login page', async ({ page }) => {
		await page.goto('/login');
		expect(await violations(page)).toEqual([]);
	});
});

for (const [name, path] of [
	['map', '/'],
	['list', '/places'],
	['new place form', '/places/new']
] as const) {
	test(name, async ({ page }) => {
		await page.goto(path);
		await page.waitForLoadState('networkidle');
		expect(await violations(page)).toEqual([]);
	});
}

test('filters panel open', async ({ page }) => {
	await page.goto('/places');
	await page.getByRole('button', { name: /^Filtres/ }).click();
	expect(await violations(page)).toEqual([]);
});
