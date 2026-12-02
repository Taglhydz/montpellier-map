import { describe, expect, it } from 'vitest';
import { hashPassword, verifyDummyPassword, verifyPassword } from './password.ts';

describe('password hashing', () => {
	it('produces an argon2id hash, never the password itself', async () => {
		const hash = await hashPassword('correct horse battery');
		expect(hash).toMatch(/^\$argon2id\$/);
		expect(hash).not.toContain('correct horse battery');
	});

	it('salts each hash: the same password gives two different hashes', async () => {
		expect(await hashPassword('same password')).not.toBe(await hashPassword('same password'));
	});

	it('accepts the right password and rejects a wrong one', async () => {
		const hash = await hashPassword('correct horse battery');
		expect(await verifyPassword(hash, 'correct horse battery')).toBe(true);
		expect(await verifyPassword(hash, 'Correct horse battery')).toBe(false);
	});

	it('rejects instead of crashing on a malformed hash', async () => {
		expect(await verifyPassword('not-a-hash', 'whatever')).toBe(false);
	});

	it('always rejects the dummy password check', async () => {
		expect(await verifyDummyPassword('anything')).toBe(false);
	});
});
