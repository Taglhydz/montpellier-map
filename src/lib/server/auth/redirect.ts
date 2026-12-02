/**
 * Where to send the user after logging in. Only paths of this site are accepted:
 * `?redirectTo=https://evil.example` (an "open redirect") falls back to the home page.
 */
export function safeRedirectPath(target: string | null | undefined): string {
	if (!target || !target.startsWith('/') || target.startsWith('//') || target.includes('\\')) {
		return '/';
	}
	return target;
}
