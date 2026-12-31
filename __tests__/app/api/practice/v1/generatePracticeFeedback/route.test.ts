import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { LanguageCode } from "@/enums/language-codes";
import { LanguageLevel } from "@/enums/language-levels";
import { MAX_SENTENCE_LENGTH, PRACTICE_REQUESTS_PER_DAY, PRACTICE_REQUESTS_PER_MINUTE } from "@/constants/general";

const { generatePracticeFeedback } = vi.hoisted(() => ({ generatePracticeFeedback: vi.fn() }));
vi.mock("@/app/api/practice/v1/generatePracticeFeedback/generatePracticeFeedback", () => ({
    generatePracticeFeedback,
}));

import { POST } from "@/app/api/practice/v1/generatePracticeFeedback/route";

const validBody = {
    targetSentence: "Ich gehe zur Schule.",
    nativeSentence: "I go to school.",
    targetLanguage: LanguageCode.DE,
    userNativeLanguage: LanguageCode.EN,
    userLanguageLevel: LanguageLevel.A1,
};

// Each test uses its own IP so the module-level rate limiter does not carry over
let ipCounter = 0;
function makeRequest(body: unknown, ip = `192.0.2.${++ipCounter}`) {
    return new NextRequest("http://localhost/api/practice/v1/generatePracticeFeedback", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": ip },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

describe("POST /api/practice/v1/generatePracticeFeedback", () => {
    beforeEach(() => {
        generatePracticeFeedback.mockReset();
        generatePracticeFeedback.mockResolvedValue({ data: { corrected_sentences: "Ich gehe zur Schule." }, error: null });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("returns 200 with the feedback for a valid request", async () => {
        const response = await POST(makeRequest(validBody));
        expect(response.status).toBe(200);
        expect((await response.json()).error).toBeNull();
        expect(generatePracticeFeedback).toHaveBeenCalledOnce();
    });

    it("returns 400 for a body that is not JSON", async () => {
        const response = await POST(makeRequest("not json"));
        expect(response.status).toBe(400);
        expect(generatePracticeFeedback).not.toHaveBeenCalled();
    });

    it("returns 400 for an unknown language", async () => {
        const response = await POST(makeRequest({ ...validBody, targetLanguage: "xx" }));
        expect(response.status).toBe(400);
        expect(generatePracticeFeedback).not.toHaveBeenCalled();
    });

    it("returns 400 when the sentence is not text", async () => {
        const response = await POST(makeRequest({ ...validBody, targetSentence: 12345 }));
        expect(response.status).toBe(400);
    });

    it("returns 400 when the sentence is too short or too long", async () => {
        expect((await POST(makeRequest({ ...validBody, targetSentence: "Hi" }))).status).toBe(400);
        const tooLong = "a".repeat(MAX_SENTENCE_LENGTH + 1);
        expect((await POST(makeRequest({ ...validBody, targetSentence: tooLong }))).status).toBe(400);
        expect((await POST(makeRequest({ ...validBody, nativeSentence: tooLong }))).status).toBe(400);
        expect(generatePracticeFeedback).not.toHaveBeenCalled();
    });

    it("returns 502 when the model call fails", async () => {
        generatePracticeFeedback.mockResolvedValue({ data: null, error: "Unable to reach the server." });
        const response = await POST(makeRequest(validBody));
        expect(response.status).toBe(502);
        expect((await response.json()).error).toBe("Unable to reach the server.");
    });

    it("returns 429 with Retry-After once an IP sends too many requests", async () => {
        const ip = "198.51.100.42";
        for (let i = 0; i < PRACTICE_REQUESTS_PER_MINUTE; i++) {
            expect((await POST(makeRequest(validBody, ip))).status).toBe(200);
        }
        const blocked = await POST(makeRequest(validBody, ip));
        expect(blocked.status).toBe(429);
        expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
        expect(generatePracticeFeedback).toHaveBeenCalledTimes(PRACTICE_REQUESTS_PER_MINUTE);
    });

    it("returns 429 once an IP reaches the daily limit, and allows it again a day later", async () => {
        vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-01T08:00:00Z") });
        const ip = "198.51.100.43";
        const minutesPassed = (minutes: number) => vi.setSystemTime(Date.now() + minutes * 60_000);

        for (let i = 0; i < PRACTICE_REQUESTS_PER_DAY; i++) {
            expect((await POST(makeRequest(validBody, ip))).status).toBe(200);
            minutesPassed(1);
        }
        const blocked = await POST(makeRequest(validBody, ip));
        expect(blocked.status).toBe(429);
        expect((await blocked.json()).error).toContain("try again in about 24 hours");
        expect(generatePracticeFeedback).toHaveBeenCalledTimes(PRACTICE_REQUESTS_PER_DAY);

        minutesPassed(24 * 60);
        expect((await POST(makeRequest(validBody, ip))).status).toBe(200);
    });

    it("does not count invalid requests towards the limit", async () => {
        const ip = "198.51.100.44";
        for (let i = 0; i < PRACTICE_REQUESTS_PER_DAY + 1; i++) {
            expect((await POST(makeRequest({ ...validBody, targetSentence: "Hi" }, ip))).status).toBe(400);
        }
        expect((await POST(makeRequest(validBody, ip))).status).toBe(200);
    });
});
