import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PhotoViewer from './PhotoViewer.svelte';

const photos = [
	{ id: 1, width: 1600, height: 1200 },
	{ id: 2, width: 1200, height: 1600 },
	{ id: 3, width: 1600, height: 900 }
];

describe('PhotoViewer', () => {
	it('stays closed without a photo index', async () => {
		const screen = await render(PhotoViewer, { photos });
		expect(screen.container.querySelector('dialog')?.open).toBe(false);
	});

	it('shows the chosen photo in full size', async () => {
		const screen = await render(PhotoViewer, { photos, index: 1 });

		expect(screen.container.querySelector('dialog')?.open).toBe(true);
		await expect
			.element(page.getByRole('img', { name: 'Photo 2 sur 3' }))
			.toHaveAttribute('src', '/photos/2/full');
	});

	it('goes to the next and previous photo, looping', async () => {
		await render(PhotoViewer, { photos, index: 2 });

		await page.getByRole('button', { name: 'Photo suivante' }).click();
		await expect.element(page.getByRole('img', { name: 'Photo 1 sur 3' })).toBeInTheDocument();

		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(page.getByRole('img', { name: 'Photo 3 sur 3' })).toBeInTheDocument();
	});

	it('closes with the close button', async () => {
		const screen = await render(PhotoViewer, { photos, index: 0 });

		await page.getByRole('button', { name: 'Fermer' }).click();

		await expect.poll(() => screen.container.querySelector('dialog')?.open).toBe(false);
	});
});
