import type { LayoutServerLoad } from './$types';

/** Makes the logged-in user available to every page, as `data.user`. */
export const load: LayoutServerLoad = ({ locals }) => {
	return { user: locals.user };
};
