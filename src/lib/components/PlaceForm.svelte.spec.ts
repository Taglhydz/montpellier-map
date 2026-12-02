import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PlaceForm from './PlaceForm.svelte';

const BLANK_TILE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const categories = [
	{ id: 1, name: 'Restaurant', icon: '🍽️' },
	{ id: 7, name: 'Musée', icon: '🏛️' }
];

describe('PlaceForm', () => {
	it('pre-fills the values of the place being edited', async () => {
		await render(PlaceForm, {
			categories,
			values: {
				name: 'Musée Fabre',
				categoryId: '7',
				lat: '43.6116',
				lng: '3.88',
				address: '39 Bd Bonne Nouvelle'
			},
			submitLabel: 'Enregistrer',
			tileUrl: BLANK_TILE
		});

		await expect
			.element(page.getByRole('textbox', { name: 'Nom', exact: true }))
			.toHaveValue('Musée Fabre');
		await expect.element(page.getByRole('combobox', { name: 'Catégorie' })).toHaveValue('7');
		await expect.element(page.getByText(/^Emplacement choisi/)).toBeInTheDocument();
		expect(document.querySelector<HTMLInputElement>('input[name=lat]')?.value).toBe('43.6116');
	});

	it('shows the server errors, and hides each one when its field is changed', async () => {
		await render(PlaceForm, {
			categories,
			errors: { name: 'Donne un nom au lieu.', categoryId: 'Choisis une catégorie.' },
			submitLabel: 'Ajouter le lieu',
			tileUrl: BLANK_TILE
		});
		await expect.element(page.getByText('Donne un nom au lieu.')).toBeInTheDocument();

		await userEvent.fill(page.getByRole('textbox', { name: 'Nom', exact: true }), 'Le Peyrou');

		await expect.element(page.getByText('Donne un nom au lieu.')).not.toBeInTheDocument();
		await expect.element(page.getByText('Choisis une catégorie.')).toBeInTheDocument();
	});
});
