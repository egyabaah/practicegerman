/**
 * Small fixed-window rate limiter kept in memory.
 *
 * Each server instance keeps its own counts, so on Vercel this is a best-effort
 * guard against scripted use of the practice endpoint, not a hard global limit.
 * A spending limit on the OpenAI project is still the real cap on cost.
 */
type TWindow = { count: number; resetAt: number };

export type TRateLimitResult = {
    allowed: boolean;
    /** Seconds until the caller may try again; 0 when allowed */
    retryAfterSeconds: number;
};

export function createRateLimiter({
    limit,
    windowMs,
    maxKeys = 10_000,
}: {
    /** Requests allowed per key in one window */
    limit: number;
    /** Window length in milliseconds */
    windowMs: number;
    /** Upper bound on remembered keys, so memory cannot grow without limit */
    maxKeys?: number;
}) {
    const windows = new Map<string, TWindow>();

    return function check(key: string, now: number = Date.now()): TRateLimitResult {
        const current = windows.get(key);

        if (!current || now >= current.resetAt) {
            if (!current && windows.size >= maxKeys) {
                // Drop expired windows first, then the oldest one if still full
                for (const [storedKey, window] of windows) {
                    if (now >= window.resetAt) windows.delete(storedKey);
                }
                if (windows.size >= maxKeys) {
                    const oldestKey = windows.keys().next().value;
                    if (oldestKey !== undefined) windows.delete(oldestKey);
                }
            }
            windows.set(key, { count: 1, resetAt: now + windowMs });
            return { allowed: true, retryAfterSeconds: 0 };
        }

        if (current.count >= limit) {
            return {
                allowed: false,
                retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
            };
        }

        current.count++;
        return { allowed: true, retryAfterSeconds: 0 };
    };
}

/**
 * Best guess at the caller's IP address. Vercel puts the client address first
 * in x-forwarded-for.
 */
export function getClientIp(headers: Headers): string {
    const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwardedFor || headers.get("x-real-ip")?.trim() || "unknown";
}
