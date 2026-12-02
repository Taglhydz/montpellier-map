import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { DEFAULT_FILTERS } from '../filters.ts';
import FilterBar from './FilterBar.svelte';

const categories = [
	{ id: 1, name: 'Restaurant', icon: '🍽️' },
	{ id: 5, name: 'Plage', icon: '🏖️' }
];

describe('FilterBar', () => {
	it('shows the search text and keeps the panel closed at first', async () => {
		await render(FilterBar, {
			filters: { ...DEFAULT_FILTERS, q: 'plage' },
			categories,
			resultCount: 3
		});

		await expect.element(page.getByRole('searchbox')).toHaveValue('plage');
		await expect
			.element(page.getByRole('button', { name: 'Filtres' }))
			.toHaveAttribute('aria-expanded', 'false');
		await expect.element(page.getByText('Catégories')).not.toBeVisible();
	});

	it('opens the panel with the current filters ticked, and counts them', async () => {
		await render(FilterBar, {
			filters: { ...DEFAULT_FILTERS, categories: [5], status: 'to-visit', minStars: 4 },
			categories,
			resultCount: 1
		});

		await page.getByRole('button', { name: 'Filtres (3)' }).click();

		await expect.element(page.getByRole('checkbox', { name: '🏖️ Plage' })).toBeChecked();
		await expect.element(page.getByRole('checkbox', { name: '🍽️ Restaurant' })).not.toBeChecked();
		await expect.element(page.getByRole('radio', { name: 'À visiter' })).toBeChecked();
		await expect.element(page.getByRole('combobox', { name: 'Note moyenne' })).toHaveValue('4');
		await expect.element(page.getByRole('button', { name: 'Voir 1 lieu' })).toBeInTheDocument();
	});

	it('only offers the sort order in the list view', async () => {
		await render(FilterBar, {
			filters: { ...DEFAULT_FILTERS, sort: 'rating' },
			categories,
			resultCount: 2,
			showSort: true
		});
		await page.getByRole('button', { name: 'Filtres' }).click();

		await expect.element(page.getByRole('combobox', { name: 'Trier par' })).toHaveValue('note');
	});
});
