import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

/** Every API error has the same shape: { error: <code>, message: <plain English> }. */
export class ApiError extends Error {
  constructor(
    public status: ContentfulStatusCode,
    public code: string,
    message: string,
    public headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** Extra details some errors carry (UI_INTERACTION_MAPS §3.5, §6.1): which field, who was faster, fair-share counts. */
const EXTRA_KEYS = ["field", "by", "mine", "total"] as const;

/** The JSON body for an error: { error, message } plus any extra details it carries. */
export function errorBody(e: ApiError) {
  const extra: Record<string, unknown> = {};
  for (const k of EXTRA_KEYS) if (k in e) extra[k] = (e as unknown as Record<string, unknown>)[k];
  return { error: e.code, message: e.message, ...extra };
}

export function errorResponse(c: Context, e: ApiError) {
  for (const [k, v] of Object.entries(e.headers)) c.header(k, v);
  return c.json(errorBody(e), e.status);
}

// Errors shared across routes. Wording is shown to users, so it stays friendly.
export const Errors = {
  invalidCode: () => new ApiError(400, "invalid_code", "That group code didn't work. Check it and try again."),
  invalidCredentials: () =>
    new ApiError(401, "invalid_credentials", "That name and PIN didn't match. Check them and try again."),
  rateLimited: (retryAfterSec: number) =>
    new ApiError(429, "rate_limited", "Too many attempts. Please wait a few minutes and try again.", {
      "Retry-After": String(retryAfterSec),
    }),
  locked: (retryAfterSec: number) =>
    new ApiError(423, "locked", "Too many wrong PINs. This name is locked for a few minutes.", {
      "Retry-After": String(retryAfterSec),
    }),
  validation: (message: string) => new ApiError(400, "validation", message),
};
