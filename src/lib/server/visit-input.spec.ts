import { describe, expect, it } from 'vitest';
import { todayInFrance } from '../visit-form.ts';
import { parseVisitForm } from './visit-input.ts';

function form(fields: Record<string, string>, files: File[] = []): FormData {
	const data = new FormData();
	for (const [key, value] of Object.entries(fields)) data.set(key, value);
	for (const file of files) data.append('photos', file);
	return data;
}

const valid = { date: '2026-11-20', rating: '7', comment: '  Super expo ' };
const jpeg = (name = 'photo.jpg', size = 10) =>
	new File([new Uint8Array(size)], name, { type: 'image/jpeg' });

describe('parseVisitForm', () => {
	it('accepts a valid visit with photos', () => {
		const photos = [jpeg('a.jpg'), jpeg('b.jpg')];
		const result = parseVisitForm(form(valid, photos));

		expect(result).toEqual({
			success: true,
			data: { date: '2026-11-20', rating: 7, comment: 'Super expo' },
			photos
		});
	});

	it('accepts a visit without rating, comment or photo', () => {
		const result = parseVisitForm(form({ date: '2026-11-20', rating: '', comment: ' ' }));
		expect(result.success && result.data).toEqual({
			date: '2026-11-20',
			rating: null,
			comment: null
		});
	});

	it('ignores the empty file sent by browsers when no photo is chosen', () => {
		const empty = new File([], '', { type: 'application/octet-stream' });
		const result = parseVisitForm(form(valid, [empty]));
		expect(result.success && result.photos).toEqual([]);
	});

	it("accepts today's date", () => {
		expect(parseVisitForm(form({ ...valid, date: todayInFrance() })).success).toBe(true);
	});

	it.each([
		['date', { date: '' }, 'Choisis une date valide.'],
		['date', { date: '2026-02-30' }, 'Choisis une date valide.'],
		['date', { date: '20/11/2026' }, 'Choisis une date valide.'],
		['date', { date: '2999-01-01' }, 'La date ne peut pas être dans le futur.'],
		['rating', { rating: '0' }, 'La note doit aller de 0,5 à 5 étoiles.'],
		['rating', { rating: '11' }, 'La note doit aller de 0,5 à 5 étoiles.'],
		['rating', { rating: '3.5' }, 'La note doit aller de 0,5 à 5 étoiles.'],
		['comment', { comment: 'x'.repeat(2001) }, 'Le commentaire doit faire au plus 2000 caractères.']
	])('reports an error on %s for %j', (field, change, message) => {
		const result = parseVisitForm(form({ ...valid, ...change }));
		expect(!result.success && result.errors).toEqual({ [field]: message });
	});

	it('refuses more than 10 photos at once', () => {
		const result = parseVisitForm(
			form(
				valid,
				Array.from({ length: 11 }, () => jpeg())
			)
		);
		expect(!result.success && result.errors.photos).toBe('10 photos au maximum à la fois.');
	});

	it('refuses a photo over 25 MB', () => {
		const result = parseVisitForm(form(valid, [jpeg('big.jpg', 26 * 1024 * 1024)]));
		expect(!result.success && result.errors.photos).toBe('Chaque photo doit faire moins de 25 Mo.');
	});

	it('refuses a file that is not an image', () => {
		const pdf = new File([new Uint8Array(10)], 'doc.pdf', { type: 'application/pdf' });
		const result = parseVisitForm(form(valid, [pdf]));
		expect(!result.success && result.errors.photos).toBe('Seules les images sont acceptées.');
	});

	it('gives back what was typed, to re-fill the form', () => {
		const result = parseVisitForm(form({ ...valid, rating: '42' }));
		expect(!result.success && result.values).toEqual({ ...valid, rating: '42' });
	});
});
