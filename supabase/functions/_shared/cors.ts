/**
 * @fileoverview CORS headers for Edge Functions the app calls from the browser
 * with `supabase.functions.invoke`.
 *
 * supabase-js adds `x-client-info` and `apikey` to every call, on top of
 * `authorization` and `content-type`. The browser first asks the function
 * which headers it allows (the "preflight"); if any header the app sends is
 * missing from this list, the browser blocks the call before it reaches the
 * function. That is what broke the invite Email button on staging
 * (2026-12-22): send-invite allowed only Content-Type and Authorization.
 *
 * Folders starting with `_` are shared code, not deployed as functions.
 */

/** The headers supabase-js sends on `functions.invoke`. */
export const SUPABASE_CLIENT_HEADERS = ["authorization", "x-client-info", "apikey", "content-type"];

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": SUPABASE_CLIENT_HEADERS.join(", "),
};
