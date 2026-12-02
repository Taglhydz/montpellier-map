// JavaScript (types in JSDoc) rather than TypeScript: SvelteKit loads this file with Node
// directly during the build, and Node only reads .ts files natively from version 22.18.
import { defineParams } from '@sveltejs/kit/params';

/**
 * Route parameter matchers. `[id=integer]` in a folder name only matches positive integers,
 * and gives them to the route as a number: `/places/abc` is a 404 before any code runs.
 */
export const params = defineParams({
	/** @param {string} param */
	integer: (param) => (/^[1-9]\d{0,9}$/.test(param) ? Number(param) : undefined)
});
