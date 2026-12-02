import { fileURLToPath } from 'node:url';
import { expect, test, violations } from './fixtures.ts';

/**
 * The main journey of the app, in order: add a place, visit it with a photo, find it again
 * with the filters, then delete it. Each step builds on the previous one.
 */
test.describe.configure({ mode: 'serial' });

const photo = fileURLToPath(new URL('./photo.jpg', import.meta.url));

test('adds a place found with the search', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: '+ Ajouter un lieu' }).click();

	await page.getByLabel('Rechercher une adresse ou un lieu').fill('musée fabre');
	await page.getByRole('button', { name: /Musée Fabre, Montpellier/ }).click();
	// Picking a named place fills in its name and looks up its address.
	await expect(page.getByRole('textbox', { name: 'Nom', exact: true })).toHaveValue('Musée Fabre');
	await expect(page.getByLabel(/^Adresse/)).toHaveValue(
		'39 Boulevard Bonne Nouvelle 34000 Montpellier'
	);
	await page.getByLabel('Catégorie').selectOption({ label: '🏛️ Musée' });
	await page.getByRole('button', { name: 'Ajouter le lieu' }).click();

	await expect(page).toHaveURL(/\/places\/\d+$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Musée Fabre');
	await expect(page.getByText('À visiter')).toBeVisible();
	expect(await violations(page)).toEqual([]);
});

test('refuses an incomplete place', async ({ page }) => {
	await page.goto('/places/new');
	await page.getByRole('button', { name: 'Ajouter le lieu' }).click();

	await expect(page.getByText('Donne un nom au lieu.')).toBeVisible();
	await expect(page.getByText('Choisis une catégorie.')).toBeVisible();
	await expect(page.getByText('Choisis un emplacement.')).toBeVisible();
});

test('adds a visit with a rating and a photo', async ({ page }) => {
	await page.goto('/places');
	await page.getByRole('link', { name: /Musée Fabre/ }).click();
	await page.getByRole('link', { name: '+ Ajouter une visite' }).click();
	expect(await violations(page)).toEqual([]);

	await page.locator('input[type=file][name=photos]').setInputFiles(photo);
	// The date of the visit comes from the photo's EXIF data.
	await expect(page.getByText('Date reprise des photos.')).toBeVisible();
	await expect(page.getByLabel('Date de la visite')).toHaveValue('2026-08-14');
	// 4.5 stars: the 9th half-star.
	await page.locator('label.half').nth(8).click();
	await page.getByLabel(/^Commentaire/).fill('Superbe collection.');
	await page.getByRole('button', { name: 'Enregistrer la visite' }).click();

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Musée Fabre');
	await expect(page.getByText('Visité 1 fois')).toBeVisible();
	await expect(page.getByText('14 août 2026')).toBeVisible();
	await expect(page.getByText('Superbe collection.')).toBeVisible();

	// The thumbnail opens the full-size viewer.
	await page.getByRole('button', { name: 'Voir la photo en grand' }).click();
	const viewer = page.getByRole('dialog', { name: 'Photos' });
	await expect(viewer.getByRole('img', { name: 'Photo 1 sur 1' })).toBeVisible();
	expect(await violations(page)).toEqual([]);
	await viewer.getByRole('button', { name: 'Fermer' }).click();
	await expect(viewer).toBeHidden();
	// The place page, now with a rated visit and a photo.
	expect(await violations(page)).toEqual([]);
});

test('finds the place again with the search and the filters', async ({ page }) => {
	await page.goto('/places');
	await page.getByRole('searchbox', { name: 'Rechercher un lieu' }).fill('fabre');
	await expect(page).toHaveURL(/q=fabre/);
	await expect(page.getByRole('link', { name: /Musée Fabre/ })).toBeVisible();

	await page.getByRole('button', { name: /^Filtres/ }).click();
	await page.getByText('À visiter', { exact: true }).click();
	await expect(page).toHaveURL(/statut=a-visiter/);
	await expect(page.getByText('Aucun lieu ne correspond à ces filtres.')).toBeVisible();

	await page.getByText('Visités', { exact: true }).click();
	await expect(page.getByRole('link', { name: /Musée Fabre/ })).toBeVisible();

	// The filters stay when switching to the map.
	await page.getByRole('link', { name: 'Carte' }).click();
	await expect(page).toHaveURL(/\/\?.*statut=visite/);
});

test('deletes the place', async ({ page }) => {
	page.on('dialog', (dialog) => dialog.accept());
	await page.goto('/places');
	await page.getByRole('link', { name: /Musée Fabre/ }).click();
	await page.getByRole('button', { name: 'Supprimer' }).click();

	await expect(page).toHaveURL('/');
	await expect(page.getByText("Aucun lieu pour l'instant : ajoute le premier !")).toBeVisible();
});
