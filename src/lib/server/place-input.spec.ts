import { describe, expect, it } from 'vitest';
import { parsePlaceForm } from './place-input.ts';

const valid = {
	name: '  Musée Fabre ',
	categoryId: '7',
	lat: '43.6116',
	lng: '3.8800',
	address: ' 39 Bd Bonne Nouvelle 34000 Montpellier '
};

function form(fields: Record<string, string>): FormData {
	const data = new FormData();
	for (const [key, value] of Object.entries(fields)) data.set(key, value);
	return data;
}

describe('parsePlaceForm', () => {
	it('accepts a valid place, trimmed and converted', () => {
		expect(parsePlaceForm(form(valid))).toEqual({
			success: true,
			data: {
				name: 'Musée Fabre',
				categoryId: 7,
				lat: 43.6116,
				lng: 3.88,
				address: '39 Bd Bonne Nouvelle 34000 Montpellier'
			}
		});
	});

	it('stores an empty address as null', () => {
		const result = parsePlaceForm(form({ ...valid, address: '   ' }));
		expect(result.success && result.data.address).toBeNull();
	});

	it.each([
		['name', { name: '  ' }, 'Donne un nom au lieu.'],
		['name', { name: 'x'.repeat(101) }, 'Le nom doit faire au plus 100 caractères.'],
		['categoryId', { categoryId: '' }, 'Choisis une catégorie.'],
		['categoryId', { categoryId: 'abc' }, 'Choisis une catégorie.'],
		['position', { lat: '' }, 'Choisis un emplacement.'],
		['position', { lng: 'abc' }, 'Choisis un emplacement.'],
		[
			'position',
			{ lat: '48.8566', lng: '2.3522' },
			'Cet emplacement est en dehors de la zone de la carte.'
		],
		['address', { address: 'x'.repeat(201) }, "L'adresse doit faire au plus 200 caractères."]
	])('reports an error on %s for %j', (field, change, message) => {
		const result = parsePlaceForm(form({ ...valid, ...change }));

		expect(result.success).toBe(false);
		if (!result.success) expect(result.errors).toEqual({ [field]: message });
	});

	it('gives back what the user typed, to re-fill the form', () => {
		const result = parsePlaceForm(form({ ...valid, name: '' }));
		expect(!result.success && result.values).toEqual({ ...valid, name: '' });
	});

	it('treats missing fields as empty', () => {
		const result = parsePlaceForm(new FormData());
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(Object.keys(result.errors).sort()).toEqual(['categoryId', 'name', 'position']);
		}
	});
});
