// Where a link inside an email may point (KAN-77 spec D-2). Vercel sets the
// VERCEL_* system variables on every deployment; APP_BASE_URL is an optional
// override. Only these origins (and localhost outside Vercel) are accepted.
export const APP_BASE_URL = Object.freeze({
  ENV_VAR: Object.freeze({
    APP_BASE_URL: "APP_BASE_URL",
    VERCEL: "VERCEL",
    VERCEL_BRANCH_URL: "VERCEL_BRANCH_URL",
    VERCEL_PROJECT_PRODUCTION_URL: "VERCEL_PROJECT_PRODUCTION_URL",
    VERCEL_URL: "VERCEL_URL",
  }),
  HTTPS_PREFIX: "https://",
  LOCAL_HOSTNAMES: Object.freeze(["localhost", "127.0.0.1"]),
  URL_SCHEME_PATTERN: /^https?:\/\//,
} as const);
