/** Types of the place form, shared by the form component (browser) and its validation (server). */

/** Fields of the place form, as typed by the user (used to re-fill the form after an error). */
export type PlaceFormValues = {
	name: string;
	categoryId: string;
	lat: string;
	lng: string;
	address: string;
};

/** Error messages per field; `position` covers lat and lng. */
export type PlaceFormErrors = Partial<
	Record<'name' | 'categoryId' | 'position' | 'address', string>
>;
