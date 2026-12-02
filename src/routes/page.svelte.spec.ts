import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from './+page.svelte';

const user = { id: 1, username: 'tom', displayName: 'Tom' };
/** Props SvelteKit gives a page: its data, the URL parameters and the last form result. */
const props = { data: { user, places: [] }, params: {}, form: undefined };

describe('home page', () => {
	it('shows the app name and a logout button with the user name', async () => {
		await render(Page, props);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Montpellier Map');
		await expect
			.element(page.getByRole('button', { name: 'Tom · Se déconnecter' }))
			.toBeInTheDocument();
	});

	it('explains that the map is empty when there is no place yet', async () => {
		await render(Page, props);

		await expect.element(page.getByText(/Aucun lieu pour l'instant/)).toBeInTheDocument();
	});

	it('links to the form to add a place', async () => {
		await render(Page, props);

		await expect
			.element(page.getByRole('link', { name: '+ Ajouter un lieu' }))
			.toHaveAttribute('href', '/places/new');
	});
});
