import { expect, test } from './fixtures.ts';

// These tests check the login itself: they start without the saved session.
test.use({ storageState: { cookies: [], origins: [] } });

test('sends visitors to the login page, then back where they wanted to go', async ({ page }) => {
	await page.goto('/places');
	await expect(page).toHaveURL('/login?redirectTo=%2Fplaces');

	await page.getByLabel('Identifiant').fill('TOM');
	await page.getByLabel('Mot de passe').fill('mot-de-passe-de-test');
	await page.getByRole('button', { name: 'Se connecter' }).click();

	await expect(page).toHaveURL('/places');
});

test('refuses a wrong password', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('Identifiant').fill('tom');
	await page.getByLabel('Mot de passe').fill('pas le bon');
	await page.getByRole('button', { name: 'Se connecter' }).click();

	await expect(page.getByRole('alert')).toHaveText('Identifiant ou mot de passe incorrect.');
	// What was typed in the username stays; the password does not.
	await expect(page.getByLabel('Identifiant')).toHaveValue('tom');
	await expect(page.getByLabel('Mot de passe')).toHaveValue('');
});

test('logs out', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('Identifiant').fill('tom');
	await page.getByLabel('Mot de passe').fill('mot-de-passe-de-test');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page).toHaveURL('/');

	await page.getByRole('button', { name: 'Se déconnecter' }).click();

	await expect(page).toHaveURL('/login');
	await page.goto('/');
	await expect(page).toHaveURL('/login');
});
