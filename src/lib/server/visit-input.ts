import { z } from 'zod';
import {
	COMMENT_MAX_LENGTH,
	MAX_PHOTO_BYTES,
	MAX_PHOTOS,
	todayInFrance,
	type VisitFormErrors,
	type VisitFormValues
} from '../visit-form.ts';

export type { VisitFormErrors, VisitFormValues };

/** True for a real calendar day written YYYY-MM-DD (rejects 2026-02-30). */
function isRealDay(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export const visitInputSchema = z.object({
	date: z
		.string()
		.trim()
		.refine(isRealDay, 'Choisis une date valide.')
		// A visit can't be in the future (one day of margin for time zones).
		.refine((date) => date <= todayInFrance(new Date(Date.now() + 24 * 3600 * 1000)), {
			message: 'La date ne peut pas être dans le futur.'
		}),
	rating: z
		.string()
		.trim()
		.transform((value) => (value === '' ? null : Number(value)))
		.pipe(
			z
				.number()
				.int('La note doit aller de 0,5 à 5 étoiles.')
				.min(1, 'La note doit aller de 0,5 à 5 étoiles.')
				.max(10, 'La note doit aller de 0,5 à 5 étoiles.')
				.nullable()
		),
	comment: z
		.string()
		.trim()
		.max(COMMENT_MAX_LENGTH, `Le commentaire doit faire au plus ${COMMENT_MAX_LENGTH} caractères.`)
		.transform((comment) => comment || null)
});

export type VisitInput = z.infer<typeof visitInputSchema>;

export type VisitFormResult =
	| { success: true; data: VisitInput; photos: File[] }
	| { success: false; errors: VisitFormErrors; values: VisitFormValues };

function text(form: FormData, name: string): string {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
}

/** Photos sent with the form: browsers send an empty file when none is chosen. */
function photoFiles(form: FormData): File[] {
	return form
		.getAll('photos')
		.filter((value): value is File => value instanceof File && value.size > 0);
}

function checkPhotos(photos: File[]): string | null {
	if (photos.length > MAX_PHOTOS) return `${MAX_PHOTOS} photos au maximum à la fois.`;
	if (photos.some((photo) => photo.size > MAX_PHOTO_BYTES)) {
		return `Chaque photo doit faire moins de ${MAX_PHOTO_BYTES / 1024 / 1024} Mo.`;
	}
	if (photos.some((photo) => photo.type && !photo.type.startsWith('image/'))) {
		return 'Seules les images sont acceptées.';
	}
	return null;
}

/** Reads and validates the visit form (fields + photos). */
export function parseVisitForm(form: FormData): VisitFormResult {
	const values: VisitFormValues = {
		date: text(form, 'date'),
		rating: text(form, 'rating'),
		comment: text(form, 'comment')
	};
	const photos = photoFiles(form);

	const result = visitInputSchema.safeParse(values);
	const errors: VisitFormErrors = {};
	if (!result.success) {
		for (const issue of result.error.issues) {
			errors[issue.path[0] as keyof VisitFormErrors] ??= issue.message;
		}
	}
	const photoError = checkPhotos(photos);
	if (photoError) errors.photos = photoError;

	if (result.success && !photoError) return { success: true, data: result.data, photos };
	return { success: false, errors, values };
}

/** The form values of a saved visit (to pre-fill the edit form, or re-fill after an error). */
export function toVisitFormValues(visit: VisitInput): VisitFormValues {
	return {
		date: visit.date,
		rating: visit.rating === null ? '' : String(visit.rating),
		comment: visit.comment ?? ''
	};
}
