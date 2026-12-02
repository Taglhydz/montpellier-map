import { beforeEach, describe, expect, it } from 'vitest';
import { LoginRateLimiter } from './rate-limit.ts';

const MINUTE = 60_000;
let now: number;
let limiter: LoginRateLimiter;

beforeEach(() => {
	now = 0;
	limiter = new LoginRateLimiter(3, 15 * MINUTE, () => now);
});

function fail(times: number, key = 'tom') {
	for (let i = 0; i < times; i++) limiter.recordFailure(key);
}

describe('LoginRateLimiter', () => {
	it('allows attempts below the limit', () => {
		fail(2);
		expect(limiter.retryAfter('tom')).toBe(0);
	});

	it('blocks once the limit is reached, until the oldest failure leaves the window', () => {
		fail(3);
		now = 5 * MINUTE;
		expect(limiter.retryAfter('tom')).toBe(10 * MINUTE);

		now = 15 * MINUTE + 1;
		expect(limiter.retryAfter('tom')).toBe(0);
	});

	it('counts each key separately', () => {
		fail(3, 'tom');
		expect(limiter.retryAfter('alice')).toBe(0);
	});

	it('forgets the failures after a successful login', () => {
		fail(3);
		limiter.reset('tom');
		expect(limiter.retryAfter('tom')).toBe(0);
	});
});
