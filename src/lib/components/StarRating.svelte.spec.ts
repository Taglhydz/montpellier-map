import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import StarRating from './StarRating.svelte';

function checkedValue(container: HTMLElement): string | undefined {
	return container.querySelector<HTMLInputElement>('input[name=rating]:checked')?.value;
}

describe('StarRating', () => {
	it('starts without rating', async () => {
		const screen = await render(StarRating);

		await expect.element(page.getByText('Pas de note')).toBeInTheDocument();
		expect(checkedValue(screen.container)).toBe('');
	});

	it('selects half-stars by clicking', async () => {
		const onchange = vi.fn();
		const screen = await render(StarRating, { onchange });

		// The 7th half-star: the left half of the 4th star.
		await userEvent.click(screen.container.querySelectorAll<HTMLElement>('label.half')[6]);

		expect(checkedValue(screen.container)).toBe('7');
		expect(screen.container.querySelectorAll('.half.filled')).toHaveLength(7);
		expect(onchange).toHaveBeenCalled();
	});

	it('is usable with the keyboard (arrow keys move by half a star)', async () => {
		const screen = await render(StarRating, { value: 6 });

		screen.container.querySelector<HTMLInputElement>('input[value="6"]')!.focus();
		await userEvent.keyboard('{ArrowRight}');

		expect(checkedValue(screen.container)).toBe('7');
	});

	it('can remove the rating', async () => {
		const screen = await render(StarRating, { value: 8 });

		await page.getByText('Effacer').click();

		expect(checkedValue(screen.container)).toBe('');
		await expect.element(page.getByText('Pas de note')).toBeInTheDocument();
	});
});
