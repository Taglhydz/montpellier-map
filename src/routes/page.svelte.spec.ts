import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from './+page.svelte';

const user = { id: 1, username: 'tom', displayName: 'Tom' };

describe('home page', () => {
	it('shows the app name as main heading', async () => {
		await render(Page, { data: { user }, params: {} });

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Montpellier Map');
	});

	it('greets the logged-in user and offers to log out', async () => {
		await render(Page, { data: { user }, params: {} });

		await expect.element(page.getByText('Bonjour Tom !')).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Se déconnecter' })).toBeInTheDocument();
	});
});
