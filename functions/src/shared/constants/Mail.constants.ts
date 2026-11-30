// Q11 (decided 2026-11-29): the app emails go out from the project's Gmail
// account with nodemailer. The credentials live only in these environment
// variables (Vercel and .env.local), never in the repository, and never with
// the VITE_ prefix, which would put them in the browser bundle.
export const MAIL_CONFIG = Object.freeze({
  ENV_VAR: Object.freeze({
    APP_PASSWORD: "GMAIL_APP_PASSWORD",
    USER: "GMAIL_USER",
  }),
  SENDER_NAME: "Booking System",
  SERVICE: "gmail",
  // Google shows the app password in groups of four letters; SMTP wants it
  // without the spaces.
  WHITESPACE_PATTERN: /\s+/g,
} as const);
