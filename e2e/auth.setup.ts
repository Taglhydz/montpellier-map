import { expect, test as setup } from '@playwright/test';

/** Logs in once and saves the session cookie: the other tests start already logged in. */
setup('log in', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('Identifiant').fill('tom');
	await page.getByLabel('Mot de passe').fill('mot-de-passe-de-test');
	await page.getByRole('button', { name: 'Se connecter' }).click();

	// Wait for the map (the login page has the same title): the session cookie is then set.
	await expect(page).toHaveURL('/');
	await expect(page.getByRole('link', { name: '+ Ajouter un lieu' })).toBeVisible();
	await page.context().storageState({ path: 'e2e/.auth/tom.json' });
});
