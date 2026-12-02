import { expect, test } from "@playwright/test";
import {
  SEED_BUSINESS,
  SEED_PENDING_BUSINESS,
  SEED_SERVICE,
} from "../scripts/constants/SeedEmulator.constants";
import customer from "../src/i18n/locales/es/customer.json" with { type: "json" };

const MOBILE_VIEWPORT = { height: 844, width: 390 };

test("AC-KAN-113-01: a visitor sees the public catalog in name order without signing in", async ({
  page,
}) => {
  await page.goto(`/${SEED_BUSINESS.SLUG}`);
  const catalog = page.getByRole("list", {
    name: customer.businessHome.catalog.label,
  });
  await expect(catalog).toBeVisible();
  const expectedNames = Object.values(SEED_SERVICE)
    .map((service) => service.NAME)
    .sort();
  await expect(catalog.getByRole("heading")).toHaveText(expectedNames);
  await expect(page).toHaveURL(new RegExp(`/${SEED_BUSINESS.SLUG}$`));
  await page.setViewportSize(MOBILE_VIEWPORT);
  await expect(catalog).toBeVisible();
  const catalogBox = await catalog.boundingBox();
  expect(catalogBox).not.toBeNull();
  expect((catalogBox?.x ?? 0) + (catalogBox?.width ?? 0)).toBeLessThanOrEqual(
    MOBILE_VIEWPORT.width,
  );
});

test("KAN-113: a pending business exposes no public catalog", async ({
  page,
}) => {
  await page.goto(`/${SEED_PENDING_BUSINESS.SLUG}`);
  await expect(page.getByText(customer.layout.businessNotFound)).toBeVisible();
  await expect(
    page.getByRole("list", { name: customer.businessHome.catalog.label }),
  ).toHaveCount(0);
});
