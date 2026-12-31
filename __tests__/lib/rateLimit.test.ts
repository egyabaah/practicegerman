import { describe, expect, it } from "vitest";
import { createRateLimiter, getClientIp } from "@/lib/rateLimit";

describe("createRateLimiter", () => {
    it("allows requests up to the limit, then refuses with a retry time", () => {
        const check = createRateLimiter({ limit: 2, windowMs: 60_000 });
        expect(check("ip", 0).allowed).toBe(true);
        expect(check("ip", 1_000).allowed).toBe(true);
        expect(check("ip", 2_000)).toEqual({ allowed: false, retryAfterSeconds: 58 });
    });

    it("starts a new window once the old one has passed", () => {
        const check = createRateLimiter({ limit: 1, windowMs: 60_000 });
        expect(check("ip", 0).allowed).toBe(true);
        expect(check("ip", 59_999).allowed).toBe(false);
        expect(check("ip", 60_000).allowed).toBe(true);
    });

    it("counts each key separately", () => {
        const check = createRateLimiter({ limit: 1, windowMs: 60_000 });
        expect(check("a", 0).allowed).toBe(true);
        expect(check("b", 0).allowed).toBe(true);
        expect(check("a", 0).allowed).toBe(false);
    });

    it("forgets the oldest key when full instead of growing", () => {
        const check = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 2 });
        check("a", 0);
        check("b", 0);
        check("c", 0); // pushes out "a"
        expect(check("a", 0).allowed).toBe(true);
    });
});

describe("getClientIp", () => {
    it("uses the first x-forwarded-for address", () => {
        expect(getClientIp(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe("203.0.113.5");
    });

    it("falls back to x-real-ip, then to a shared key", () => {
        expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.7" }))).toBe("198.51.100.7");
        expect(getClientIp(new Headers())).toBe("unknown");
    });
});
