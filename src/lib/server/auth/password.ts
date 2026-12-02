import { hash, verify } from '@node-rs/argon2';

// @node-rs/argon2 defaults (argon2id, 19 MiB, 2 iterations) follow the OWASP recommendations.

export function hashPassword(password: string): Promise<string> {
	return hash(password);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
	try {
		return await verify(passwordHash, password);
	} catch {
		// Malformed hash: treat it as a wrong password rather than crashing the login.
		return false;
	}
}

/**
 * A valid hash of a random password, checked when the username does not exist,
 * so that a login attempt takes the same time whether the account exists or not.
 */
let dummyHash: Promise<string> | undefined;

export async function verifyDummyPassword(password: string): Promise<false> {
	dummyHash ??= hash(crypto.randomUUID());
	await verifyPassword(await dummyHash, password);
	return false;
}
