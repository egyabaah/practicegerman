import { TPracticeFeedbackResult } from "@/types/types";
import { generatePracticeFeedback } from "./generatePracticeFeedback";
import { NextRequest } from "next/server";
import { z } from "zod";
import { LanguageLevel } from "@/enums/language-levels";
import { LanguageCode } from "@/enums/language-codes";
import {
    MAX_SENTENCE_LENGTH,
    MIN_SENTENCE_LENGTH,
    PRACTICE_REQUESTS_PER_DAY,
    PRACTICE_REQUESTS_PER_MINUTE,
} from "@/constants/general";
import { createRateLimiter, getClientIp } from "@/lib/rateLimit";

// Per-IP limits on calls that reach OpenAI
const perMinuteLimiter = createRateLimiter({ limit: PRACTICE_REQUESTS_PER_MINUTE, windowMs: 60_000 });
const perDayLimiter = createRateLimiter({ limit: PRACTICE_REQUESTS_PER_DAY, windowMs: 24 * 60 * 60_000 });

// Shape of a valid request body, checked before anything is sent to the model
const PracticeRequestBody = z.object({
    targetSentence: z
        .string()
        .min(MIN_SENTENCE_LENGTH, `Please enter a sentence with at least ${MIN_SENTENCE_LENGTH} characters`)
        .max(MAX_SENTENCE_LENGTH, `Please keep your sentences under ${MAX_SENTENCE_LENGTH} characters`)
        .refine((value) => value.trim().length > 0, "Please enter a sentence"),
    nativeSentence: z
        .string()
        .max(MAX_SENTENCE_LENGTH, `Please keep the intended meaning under ${MAX_SENTENCE_LENGTH} characters`)
        .optional(),
    targetLanguage: z.nativeEnum(LanguageCode),
    userNativeLanguage: z.nativeEnum(LanguageCode),
    userLanguageLevel: z.nativeEnum(LanguageLevel),
});

function errorResponse(error: string, status: number, headers?: HeadersInit) {
    const body: TPracticeFeedbackResult = { data: null, error };
    return Response.json(body, { status, headers });
}

function tooManyRequests(error: string, retryAfterSeconds: number) {
    return errorResponse(error, 429, { "Retry-After": String(retryAfterSeconds) });
}

export async function POST(request: NextRequest) {
    try {
        // Parse and validate the request body
        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return errorResponse("Invalid request body.", 400);
        }
        const parsed = PracticeRequestBody.safeParse(body);
        if (!parsed.success) {
            const message = parsed.error.issues[0]?.message ?? "Invalid parameters, please check your selection and try again.";
            return errorResponse(message, 400);
        }
        const {
            targetSentence: learnerSentence,
            nativeSentence: learnerSentenceNativeMeaning,
            targetLanguage,
            userLanguageLevel,
            userNativeLanguage,
        } = parsed.data;

        // Refuse callers over the limit before calling OpenAI. Invalid requests never
        // get here, so a typo does not use up one of the day's requests.
        const clientIp = getClientIp(request.headers);
        const minute = perMinuteLimiter(clientIp);
        if (!minute.allowed) {
            return tooManyRequests(
                `Too many requests. Please wait ${minute.retryAfterSeconds} seconds and try again.`,
                minute.retryAfterSeconds,
            );
        }
        const day = perDayLimiter(clientIp);
        if (!day.allowed) {
            const hours = Math.ceil(day.retryAfterSeconds / 3600);
            return tooManyRequests(
                `You have reached the limit of ${PRACTICE_REQUESTS_PER_DAY} requests per day. Please try again in about ${hours} ${hours === 1 ? "hour" : "hours"}.`,
                day.retryAfterSeconds,
            );
        }

        // Call backend to generate feedback
        const response = await generatePracticeFeedback({
            learnerSentence,
            learnerSentenceNativeMeaning,
            targetLanguage,
            userLanguageLevel,
            userNativeLanguage,
        });
        // The model call failed or returned nothing usable
        if (response.error) {
            return errorResponse(response.error, 502);
        }
        return Response.json(response);
    } catch {
        return errorResponse("Oops, something went wrong processing your request. Please try again.", 500);
    }
}
