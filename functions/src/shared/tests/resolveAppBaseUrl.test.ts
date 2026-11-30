import { describe, expect, it } from "vitest";
import { resolveAppBaseUrl } from "../resolveAppBaseUrl.js";

const PRODUCTION_HOST = "booking-system-web-omega.vercel.app";
const PRODUCTION_ORIGIN = `https://${PRODUCTION_HOST}`;
const PREVIEW_HOST = "booking-system-web-git-sprint2-siroko2.vercel.app";

const ON_VERCEL = Object.freeze({
  VERCEL: "1",
  VERCEL_BRANCH_URL: PREVIEW_HOST,
  VERCEL_PROJECT_PRODUCTION_URL: PRODUCTION_HOST,
});

describe("resolveAppBaseUrl (KAN-77 spec D-2)", () => {
  it("uses the browser origin when it is the production domain", () => {
    expect(resolveAppBaseUrl(PRODUCTION_ORIGIN, ON_VERCEL)).toBe(
      PRODUCTION_ORIGIN,
    );
  });

  it("uses the browser origin when it is the current Vercel deployment", () => {
    expect(resolveAppBaseUrl(`https://${PREVIEW_HOST}`, ON_VERCEL)).toBe(
      `https://${PREVIEW_HOST}`,
    );
  });

  it("never puts another site in the link: falls back to production", () => {
    expect(resolveAppBaseUrl("https://phishing.example", ON_VERCEL)).toBe(
      PRODUCTION_ORIGIN,
    );
  });

  it("ignores localhost on Vercel", () => {
    expect(resolveAppBaseUrl("http://localhost:5173", ON_VERCEL)).toBe(
      PRODUCTION_ORIGIN,
    );
  });

  it("accepts localhost outside Vercel (local development)", () => {
    expect(resolveAppBaseUrl("http://localhost:5173", {})).toBe(
      "http://localhost:5173",
    );
  });

  it("prefers APP_BASE_URL as the fallback", () => {
    expect(
      resolveAppBaseUrl(null, {
        ...ON_VERCEL,
        APP_BASE_URL: "https://reservas.example",
      }),
    ).toBe("https://reservas.example");
  });

  it("answers null when no origin is known", () => {
    expect(resolveAppBaseUrl("https://phishing.example", {})).toBeNull();
  });
});
