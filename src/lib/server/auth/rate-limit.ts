/**
 * Counts failed login attempts per key (here: client IP) over a sliding window.
 * Kept in memory: enough for one server, and reset when it restarts.
 */
export class LoginRateLimiter {
	readonly #failures = new Map<string, number[]>();

	constructor(
		readonly maxFailures = 5,
		readonly windowMs = 15 * 60 * 1000,
		private readonly now: () => number = Date.now
	) {}

	/** Milliseconds to wait before trying again, or 0 if the attempt is allowed. */
	retryAfter(key: string): number {
		const recent = this.#recentFailures(key);
		if (recent.length < this.maxFailures) return 0;
		return recent[0] + this.windowMs - this.now();
	}

	recordFailure(key: string): void {
		const recent = this.#recentFailures(key);
		recent.push(this.now());
		this.#failures.set(key, recent);
	}

	reset(key: string): void {
		this.#failures.delete(key);
	}

	#recentFailures(key: string): number[] {
		const since = this.now() - this.windowMs;
		const recent = (this.#failures.get(key) ?? []).filter((time) => time > since);
		if (recent.length === 0) this.#failures.delete(key);
		return recent;
	}
}
