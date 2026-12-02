import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { todayInFrance } from '../visit-form.ts';
import VisitForm from './VisitForm.svelte';

describe('VisitForm', () => {
	it("proposes today's date and no rating by default", async () => {
		await render(VisitForm, { submitLabel: 'Enregistrer la visite' });

		await expect.element(page.getByLabelText('Date de la visite')).toHaveValue(todayInFrance());
		await expect.element(page.getByText('Pas de note')).toBeInTheDocument();
	});

	it('pre-fills the values of the visit being edited', async () => {
		const screen = await render(VisitForm, {
			values: { date: '2026-11-20', rating: '7', comment: 'Super expo' },
			submitLabel: 'Enregistrer'
		});

		await expect.element(page.getByLabelText('Date de la visite')).toHaveValue('2026-11-20');
		await expect.element(page.getByText('3,5 sur 5', { exact: true }).last()).toBeInTheDocument();
		expect(
			screen.container.querySelector<HTMLInputElement>('input[name=rating]:checked')?.value
		).toBe('7');
		await expect
			.element(page.getByRole('textbox', { name: /Commentaire/ }))
			.toHaveValue('Super expo');
	});

	it('lists the saved photos with a checkbox to remove each one', async () => {
		await render(VisitForm, {
			existingPhotos: [{ id: 3 }, { id: 4 }],
			submitLabel: 'Enregistrer'
		});

		await expect.element(page.getByText('Photos enregistrées')).toBeInTheDocument();
		await expect
			.element(page.getByRole('checkbox', { name: 'Supprimer' }).first())
			.toHaveAttribute('value', '3');
		await expect.element(page.getByLabelText(/Ajouter des photos/)).toBeInTheDocument();
	});

	it('hides the date error once the date is changed', async () => {
		await render(VisitForm, {
			errors: { date: 'La date ne peut pas être dans le futur.' },
			submitLabel: 'Enregistrer'
		});
		await expect
			.element(page.getByText('La date ne peut pas être dans le futur.'))
			.toBeInTheDocument();

		await userEvent.fill(page.getByLabelText('Date de la visite'), '2026-11-01');

		await expect
			.element(page.getByText('La date ne peut pas être dans le futur.'))
			.not.toBeInTheDocument();
	});
});
