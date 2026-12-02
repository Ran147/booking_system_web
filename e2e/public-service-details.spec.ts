import { expect, test } from "@playwright/test";
import {
  SEED_BUSINESS,
  SEED_SERVICE,
} from "../scripts/constants/SeedEmulator.constants";
import customer from "../src/i18n/locales/es/customer.json" with { type: "json" };

test("AC-KAN-114-01 and AC-KAN-114-04: a visitor opens a service detail modal and closes it", async ({
  page,
}) => {
  await page.goto(`/${SEED_BUSINESS.SLUG}`);

  await page
    .getByRole("button", { name: new RegExp(SEED_SERVICE.COLOR.NAME) })
    .click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: SEED_SERVICE.COLOR.NAME }),
  ).toBeVisible();
  await expect(dialog.getByText(SEED_SERVICE.COLOR.DESCRIPTION)).toBeVisible();
  await expect(dialog.getByText("1 hora y 30 minutos")).toBeVisible();

  await dialog
    .getByRole("button", { name: customer.businessHome.details.closeAction })
    .click();

  await expect(dialog).toHaveCount(0);
});

const DETAIL_MOBILE_VIEWPORT = { height: 844, width: 390 };

test("KAN-114: keyboard opens the native card and Escape restores focus", async ({
  page,
}) => {
  await page.goto(`/${SEED_BUSINESS.SLUG}`);
  const trigger = page.getByRole("button", {
    name: SEED_SERVICE.COLOR.NAME,
    exact: true,
  });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: SEED_SERVICE.COLOR.NAME }),
  ).toBeVisible();
  const close = dialog.getByRole("button", {
    name: customer.businessHome.details.closeAction,
  });
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", {
      name: customer.businessHome.details.selectAction,
    }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("KAN-114: modal remains inside the mobile viewport", async ({ page }) => {
  await page.setViewportSize(DETAIL_MOBILE_VIEWPORT);
  await page.goto(`/${SEED_BUSINESS.SLUG}`);
  await page
    .getByRole("button", { name: SEED_SERVICE.COLOR.NAME, exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: SEED_SERVICE.COLOR.NAME }),
  ).toBeVisible();
  const headingBounds = await page
    .getByRole("dialog")
    .getByRole("heading", { name: SEED_SERVICE.COLOR.NAME })
    .boundingBox();
  expect(headingBounds).not.toBeNull();
  expect(headingBounds?.width).toBeLessThanOrEqual(
    DETAIL_MOBILE_VIEWPORT.width,
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: customer.businessHome.details.closeAction })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
