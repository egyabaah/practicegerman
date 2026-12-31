import { LanguageCode } from "@/enums/language-codes";
import { LanguageLevel } from "@/enums/language-levels";

export const DEFAULT_TARGET_LANGUAGE = LanguageCode.DE;
export const DEFAULT_NATIVE_LANGUAGE = LanguageCode.EN;
export const DEFAULT_LANGUAGE_LEVEL = LanguageLevel.A1
// Limits on what one practice request may contain
export const MIN_SENTENCE_LENGTH = 5;
export const MAX_SENTENCE_LENGTH = 1000;

// Per-IP limits on practice requests, which each call OpenAI
export const PRACTICE_REQUESTS_PER_MINUTE = 6;
export const PRACTICE_REQUESTS_PER_DAY = 60;
