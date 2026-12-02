/** Types and limits of the visit form, shared by the form (browser) and its validation (server). */

export type VisitFormValues = {
	date: string;
	rating: string;
	comment: string;
};

export type VisitFormErrors = Partial<Record<'date' | 'rating' | 'comment' | 'photos', string>>;

export const COMMENT_MAX_LENGTH = 2000;
/** Photos per submission: enough for a visit, small enough to upload on mobile data. */
export const MAX_PHOTOS = 10;
/** Per photo, before processing (phone photos are 2–12 MB). */
export const MAX_PHOTO_BYTES = 25 * 1024 * 1024;

/** Today's date as YYYY-MM-DD, in the French time zone (the default date of a visit). */
export function todayInFrance(now = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'Europe/Paris',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(now);
}
