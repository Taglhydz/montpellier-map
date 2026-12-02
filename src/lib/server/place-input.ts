import { z } from 'zod';
import type { PlaceFormErrors, PlaceFormValues } from '../place-form.ts';
import { isInZone } from '../zone.ts';

export type { PlaceFormErrors, PlaceFormValues };

export const NAME_MAX_LENGTH = 100;
export const ADDRESS_MAX_LENGTH = 200;

const coordinate = z
	.string()
	.trim()
	.min(1, 'Choisis un emplacement.')
	.transform(Number)
	.pipe(z.number('Choisis un emplacement.').refine(Number.isFinite, 'Choisis un emplacement.'));

export const placeInputSchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(1, 'Donne un nom au lieu.')
			.max(NAME_MAX_LENGTH, `Le nom doit faire au plus ${NAME_MAX_LENGTH} caractères.`),
		categoryId: z.coerce
			.number('Choisis une catégorie.')
			.int('Choisis une catégorie.')
			.positive('Choisis une catégorie.'),
		lat: coordinate,
		lng: coordinate,
		address: z
			.string()
			.trim()
			.max(ADDRESS_MAX_LENGTH, `L'adresse doit faire au plus ${ADDRESS_MAX_LENGTH} caractères.`)
			.transform((address) => address || null)
	})
	.refine((place) => isInZone(place), {
		message: 'Cet emplacement est en dehors de la zone de la carte.',
		path: ['position']
	});

export type PlaceInput = z.infer<typeof placeInputSchema>;

export type PlaceFormResult =
	| { success: true; data: PlaceInput }
	| { success: false; errors: PlaceFormErrors; values: PlaceFormValues };

function text(form: FormData, name: string): string {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
}

/** Reads and validates the place form. */
export function parsePlaceForm(form: FormData): PlaceFormResult {
	const values: PlaceFormValues = {
		name: text(form, 'name'),
		categoryId: text(form, 'categoryId'),
		lat: text(form, 'lat'),
		lng: text(form, 'lng'),
		address: text(form, 'address')
	};

	const result = placeInputSchema.safeParse(values);
	if (result.success) return { success: true, data: result.data };

	const errors: PlaceFormErrors = {};
	for (const issue of result.error.issues) {
		const field = issue.path[0];
		const key = field === 'lat' || field === 'lng' ? 'position' : (field as keyof PlaceFormErrors);
		errors[key] ??= issue.message;
	}
	return { success: false, errors, values };
}

/** The form values of an existing place (to pre-fill the edit form, or re-fill after an error). */
export function toFormValues(
	place: Omit<PlaceInput, 'address'> & { address: string | null }
): PlaceFormValues {
	return {
		name: place.name,
		categoryId: String(place.categoryId),
		lat: String(place.lat),
		lng: String(place.lng),
		address: place.address ?? ''
	};
}
