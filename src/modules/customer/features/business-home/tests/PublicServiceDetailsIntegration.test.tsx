import { act, screen, waitFor, within } from "@testing-library/react";
import type { RouteObject } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BUSINESS_STATUS, type BusinessPublicProfile } from "@/domain";
import { fetchBusinessPublicProfileBySlug } from "@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug";
import {
  renderRoutesWithProviders,
  SIGNED_OUT_SESSION,
  testI18n,
} from "@/test-utils";
import type { Nullable } from "@/types";
import { createPublicServiceDetailsIntegrationPage } from "./PublicServiceDetailsIntegration.page";
import { fetchPublicServiceDetail } from "../api/fetchPublicServiceDetail";
import { fetchPublicServicePage } from "../api/fetchPublicServicePage";
import { PublicServiceCatalogWithDetails } from "../components/PublicServiceCatalogWithDetails";
import type { PublicServiceDetail } from "../models";

vi.mock("@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug");
vi.mock("../api/fetchPublicServiceDetail");
vi.mock("../api/fetchPublicServicePage");

const BUSINESS: BusinessPublicProfile = {
  contactEmail: null,
  contactPhone: null,
  currency: "USD",
  description: null,
  id: "business-a",
  logoUrl: null,
  name: "Business A",
  slug: "negocio-a",
  socialLinks: [],
  status: BUSINESS_STATUS.ACTIVE,
};
const FIRST_SERVICE = {
  description: "Descripcion del catalogo",
  durationMinutes: 30,
  id: "service-0",
  name: "Servicio 01",
  priceInCents: 2500,
};
const SERVICES = Array.from({ length: 9 }, (_, index) => ({
  description: "Descripcion del catalogo",
  durationMinutes: 30,
  id: "service-" + index,
  name: "Servicio " + String(index + 1).padStart(2, "0"),
  priceInCents: 2500,
}));
const DETAIL: PublicServiceDetail = {
  description: "Descripcion completa del servicio",
  durationMinutes: 90,
  id: FIRST_SERVICE.id,
  imageUrl: "https://example.test/service.jpg",
  name: "Detalle actualizado",
  priceInCents: 3500,
};
const ROUTES: RouteObject[] = [
  { element: <PublicServiceCatalogWithDetails />, path: "/:businessSlug" },
];
const renderPage = (): ReturnType<typeof renderRoutesWithProviders> =>
  renderRoutesWithProviders(ROUTES, {
    initialPath: "/negocio-a",
    session: SIGNED_OUT_SESSION,
  });
const createDeferredDetail = (): {
  readonly promise: Promise<Nullable<PublicServiceDetail>>;
  readonly resolve: (value: Nullable<PublicServiceDetail>) => void;
} => {
  let resolveDetail: (value: Nullable<PublicServiceDetail>) => void = () =>
    undefined;
  const promise = new Promise<Nullable<PublicServiceDetail>>((resolve) => {
    resolveDetail = resolve;
  });
  return { promise, resolve: resolveDetail };
};
const expectReadyDetail = async (): Promise<void> => {
  expect(
    await within(await screen.findByRole("dialog")).findByRole("heading", {
      name: DETAIL.name,
    }),
  ).toBeVisible();
};

describe("KAN-114: production composition with KAN-113", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(BUSINESS);
    vi.mocked(fetchPublicServicePage).mockResolvedValue({
      items: SERVICES,
      nextCursor: null,
      totalCount: 9,
    });
    vi.mocked(fetchPublicServiceDetail).mockResolvedValue(DETAIL);
  });
  afterEach(async () => {
    await testI18n.changeLanguage("es");
  });

  it("AC-KAN-114-01: composes the real modal without changing nine-item catalog or duplicating queries", async () => {
    renderPage();
    const page = createPublicServiceDetailsIntegrationPage();
    await screen.findByText(FIRST_SERVICE.name);
    expect(screen.getAllByRole("listitem")).toHaveLength(9);
    await page.clickService(FIRST_SERVICE.name);
    await expectReadyDetail();
    expect(within(page.dialog()).getByText(DETAIL.description)).toBeVisible();
    expect(within(page.dialog()).getByRole("img")).toHaveAttribute(
      "src",
      DETAIL.imageUrl,
    );
    expect(within(page.dialog()).getByText(/35/)).toBeVisible();
    expect(fetchPublicServiceDetail).toHaveBeenCalledWith(
      BUSINESS.id,
      FIRST_SERVICE.id,
    );
    expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(1);
    expect(fetchPublicServicePage).toHaveBeenCalledTimes(1);
    expect(fetchPublicServicePage).toHaveBeenCalledWith(
      expect.objectContaining({ businessId: BUSINESS.id, pageSize: 9 }),
    );
  });

  it.each(["{Enter}", " "])(
    "AC-KAN-114-01: native card action opens by keyboard %s and restores focus",
    async (key) => {
      renderPage();
      await screen.findByText(FIRST_SERVICE.name);
      const page = createPublicServiceDetailsIntegrationPage();
      const trigger = page.serviceButton(FIRST_SERVICE.name);
      trigger.focus();
      await page.keyboard(key);
      await expectReadyDetail();
      expect(page.closeButton()).toHaveFocus();
      const selectionAction = within(page.dialog()).getByRole("button", {
        name: testI18n.t("customer:businessHome.details.selectAction"),
      });
      await page.keyboard("{Tab}");
      expect(selectionAction).toHaveFocus();
      await page.keyboard("{Tab}");
      expect(page.closeButton()).toHaveFocus();
      await page.keyboard("{Shift>}{Tab}{/Shift}");
      expect(selectionAction).toHaveFocus();
      await page.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    },
  );

  it("AC-KAN-114-01: close button restores the card and body scrolling", async () => {
    renderPage();
    await screen.findByText(FIRST_SERVICE.name);
    const page = createPublicServiceDetailsIntegrationPage();
    await page.clickService(FIRST_SERVICE.name);
    await expectReadyDetail();
    expect(document.body.style.overflow).toBe("hidden");
    await page.clickClose();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(page.serviceButton(FIRST_SERVICE.name)).toHaveFocus();
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("AC-KAN-114-02: reopens with a fresh server request and hides cached content while revalidating", async () => {
    renderPage();
    await screen.findByText(FIRST_SERVICE.name);
    const page = createPublicServiceDetailsIntegrationPage();
    await page.clickService(FIRST_SERVICE.name);
    await expectReadyDetail();
    await page.clickClose();
    const pending = createDeferredDetail();
    vi.mocked(fetchPublicServiceDetail).mockReturnValueOnce(pending.promise);
    await page.clickService(FIRST_SERVICE.name);
    await waitFor(() =>
      expect(fetchPublicServiceDetail).toHaveBeenCalledTimes(2),
    );
    expect(
      within(page.dialog()).queryByText(DETAIL.description),
    ).not.toBeInTheDocument();
    await act(async () => {
      pending.resolve({ ...DETAIL, description: "Contenido revalidado" });
    });
    expect(
      await within(page.dialog()).findByText("Contenido revalidado"),
    ).toBeVisible();
  });

  it("AC-KAN-114-02: unavailable service refreshes only the catalog, without a detail refetch loop", async () => {
    vi.mocked(fetchPublicServiceDetail).mockResolvedValueOnce(null);
    renderPage();
    await screen.findByText(FIRST_SERVICE.name);
    const page = createPublicServiceDetailsIntegrationPage();
    await page.clickService(FIRST_SERVICE.name);
    expect(
      await within(page.dialog()).findByText(
        testI18n.t("customer:businessHome.details.notFound"),
      ),
    ).toBeVisible();
    await waitFor(() =>
      expect(fetchPublicServicePage).toHaveBeenCalledTimes(2),
    );
    expect(fetchPublicServiceDetail).toHaveBeenCalledTimes(1);
  });

  it("AC-KAN-114-03: network error supports retry inside the modal", async () => {
    vi.mocked(fetchPublicServiceDetail).mockRejectedValueOnce(
      new Error("offline"),
    );
    renderPage();
    await screen.findByText(FIRST_SERVICE.name);
    const page = createPublicServiceDetailsIntegrationPage();
    await page.clickService(FIRST_SERVICE.name);
    expect(await within(page.dialog()).findByRole("alert")).toHaveTextContent(
      testI18n.t("common:errors.network"),
    );
    await page.clickRetry();
    await expectReadyDetail();
    expect(fetchPublicServiceDetail).toHaveBeenCalledTimes(2);
  });

  it.each([null, "invalid-currency"])(
    "AC-KAN-114-01: currency %s never becomes an assumed CRC price",
    async (currency) => {
      vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue({
        ...BUSINESS,
        currency,
      });
      renderPage();
      await screen.findByText(FIRST_SERVICE.name);
      const page = createPublicServiceDetailsIntegrationPage();
      await page.clickService(FIRST_SERVICE.name);
      await expectReadyDetail();
      expect(
        within(page.dialog()).getByText(
          testI18n.t("customer:businessHome.catalog.currencyUnavailable"),
        ),
      ).toBeVisible();
    },
  );

  it("AC-KAN-114-04/05: English hours/minutes and absent optional media/text", async () => {
    await testI18n.changeLanguage("en");
    vi.mocked(fetchPublicServiceDetail).mockResolvedValue({
      ...DETAIL,
      description: "",
      imageUrl: null,
    });
    renderPage();
    await screen.findByText(FIRST_SERVICE.name);
    const page = createPublicServiceDetailsIntegrationPage();
    await page.clickService(FIRST_SERVICE.name);
    await expectReadyDetail();
    expect(within(page.dialog()).getByText("1 hour 30 minutes")).toBeVisible();
    expect(within(page.dialog()).queryByRole("img")).not.toBeInTheDocument();
    expect(
      within(page.dialog()).queryByText(DETAIL.description),
    ).not.toBeInTheDocument();
  });

  it("KAN-114: changing business closes detail, discards old selection and scopes repeated service IDs", async () => {
    vi.mocked(fetchBusinessPublicProfileBySlug).mockImplementation(
      async (slug) => ({
        ...BUSINESS,
        id: slug === BUSINESS.slug ? "business-a" : "business-b",
        slug,
      }),
    );
    const rendered = renderPage();
    await screen.findByText(FIRST_SERVICE.name);
    const page = createPublicServiceDetailsIntegrationPage();
    await page.clickService(FIRST_SERVICE.name);
    await expectReadyDetail();
    await act(async () => {
      await rendered.router.navigate("/negocio-b");
    });
    await screen.findByText(FIRST_SERVICE.name);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await page.clickService(FIRST_SERVICE.name);
    await expectReadyDetail();
    expect(fetchPublicServiceDetail).toHaveBeenLastCalledWith(
      "business-b",
      FIRST_SERVICE.id,
    );
    await act(async () => {
      await rendered.router.navigate("/negocio-a");
    });
    await screen.findByText(FIRST_SERVICE.name);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    [45, "45 minutos"],
    [60, "1 hora"],
  ] as const)(
    "AC-KAN-114-04: formats %s minutes as %s",
    async (durationMinutes, expectedDuration) => {
      vi.mocked(fetchPublicServiceDetail).mockResolvedValue({
        ...DETAIL,
        durationMinutes,
      });
      renderPage();
      await screen.findByText(FIRST_SERVICE.name);
      const page = createPublicServiceDetailsIntegrationPage();
      await page.clickService(FIRST_SERVICE.name);
      await expectReadyDetail();
      expect(
        within(page.dialog()).getByText(expectedDuration, { exact: true }),
      ).toBeVisible();
    },
  );
  it("KAN-114: a request finishing after close cannot reopen the modal", async () => {
    const pending = createDeferredDetail();
    vi.mocked(fetchPublicServiceDetail).mockReturnValueOnce(pending.promise);
    renderPage();
    await screen.findByText(FIRST_SERVICE.name);
    const page = createPublicServiceDetailsIntegrationPage();
    await page.clickService(FIRST_SERVICE.name);
    await page.keyboard("{Escape}");
    await act(async () => {
      pending.resolve(DETAIL);
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
