export const PASSWORD_MIN_LENGTH = 10;
/** Argon2 accepts more, but there is no reason to hash megabytes of text. */
export const PASSWORD_MAX_LENGTH = 256;

const USERNAME_PATTERN = /^[a-z0-9_-]{3,32}$/;

/** Usernames are case-insensitive: they are stored and compared in lowercase. */
export function normalizeUsername(username: string): string {
	return username.trim().toLowerCase();
}

/** Returns an error message in French, or null if the username is valid. */
export function validateUsername(username: string): string | null {
	if (!USERNAME_PATTERN.test(username)) {
		return "L'identifiant doit faire 3 à 32 caractères : lettres minuscules, chiffres, - ou _.";
	}
	return null;
}

/** Returns an error message in French, or null if the password is valid. */
export function validatePassword(password: string): string | null {
	if (password.length < PASSWORD_MIN_LENGTH) {
		return `Le mot de passe doit faire au moins ${PASSWORD_MIN_LENGTH} caractères.`;
	}
	if (password.length > PASSWORD_MAX_LENGTH) {
		return `Le mot de passe doit faire au plus ${PASSWORD_MAX_LENGTH} caractères.`;
	}
	return null;
}
