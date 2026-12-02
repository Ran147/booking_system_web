import { act, screen, waitFor } from "@testing-library/react";
import type { RouteObject } from "react-router";
import { BUSINESS_STATUS, type BusinessPublicProfile } from "@/domain";
import { customerRoutes } from "@/modules/customer";
import { fetchBusinessPublicProfileBySlug } from "@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug";
import {
  renderRoutesWithProviders,
  SIGNED_OUT_SESSION,
  testI18n,
} from "@/test-utils";
import { fetchPublicServicePage } from "../api";
import { createPublicServiceCatalogPage } from "./PublicServiceCatalog.page";
import { PublicServiceCatalogSection } from "../components/PublicServiceCatalogSection";

vi.mock("../api/fetchPublicServicePage");
vi.mock("@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug");

const BUSINESS = {
  contactEmail: null,
  contactPhone: null,
  currency: "USD",
  description: null,
  id: "business-one",
  logoUrl: null,
  name: "Negocio Uno",
  slug: "negocio-uno",
  socialLinks: [],
  status: BUSINESS_STATUS.ACTIVE,
} satisfies BusinessPublicProfile;

const ROUTES: RouteObject[] = [
  { element: <PublicServiceCatalogSection />, path: "/:businessSlug" },
];

const renderBusinessHome = (): ReturnType<typeof renderRoutesWithProviders> => {
  return renderRoutesWithProviders(ROUTES, {
    initialPath: `/${BUSINESS.slug}`,
    session: SIGNED_OUT_SESSION,
  });
};

describe("BusinessHomePage", () => {
  beforeEach(() => {
    vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(BUSINESS);
  });

  it("KAN-113: lists the active services returned for the URL business", async () => {
    vi.mocked(fetchPublicServicePage).mockResolvedValue({
      items: [
        {
          durationMinutes: 45,
          id: "service-one",
          name: "Corte clÃ¡sico",
          priceInCents: 120000,
        },
      ],
      nextCursor: null,
      totalCount: 1,
    });

    renderBusinessHome();

    expect(
      await createPublicServiceCatalogPage().findCatalog(),
    ).toBeInTheDocument();
    expect(screen.getByText("Corte clÃ¡sico")).toBeInTheDocument();
    expect(screen.getByText(/US\$/)).toBeInTheDocument();
    expect(fetchPublicServicePage).toHaveBeenCalledWith(
      expect.objectContaining({ businessId: BUSINESS.id }),
    );
  });

  it("KAN-113: shows an empty state without active services", async () => {
    vi.mocked(fetchPublicServicePage).mockResolvedValue({
      items: [],
      nextCursor: null,
      totalCount: 0,
    });

    renderBusinessHome();

    expect(
      await screen.findByText(
        testI18n.t("customer:businessHome.catalog.empty"),
      ),
    ).toBeInTheDocument();
  });

  it("KAN-113: reports a network failure and retries the catalog query", async () => {
    vi.mocked(fetchPublicServicePage)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ items: [], nextCursor: null, totalCount: 0 });

    renderBusinessHome();
    const page = createPublicServiceCatalogPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      testI18n.t("common:errors.network"),
    );
    await page.clickRetry();

    expect(
      await screen.findByText(
        testI18n.t("customer:businessHome.catalog.empty"),
      ),
    ).toBeInTheDocument();
    expect(fetchPublicServicePage).toHaveBeenCalledTimes(2);
  });
});

const PUBLIC_SERVICE = {
  description: "Service description",
  durationMinutes: 30,
  id: "service-one",
  name: "Public service",
  priceInCents: 2500,
};
const SERVICE_PAGE = {
  items: [PUBLIC_SERVICE],
  nextCursor: null,
  totalCount: 1,
};

describe("KAN-113: catalog edge cases", () => {
  beforeEach(() => {
    vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(BUSINESS);
    vi.mocked(fetchPublicServicePage).mockResolvedValue(SERVICE_PAGE);
  });
  it("shows the optional public description", async () => {
    renderBusinessHome();
    expect(
      await screen.findByText(PUBLIC_SERVICE.description),
    ).toBeInTheDocument();
  });
  it.each([null, "", "invalid-currency"])(
    "shows price unavailable without usable currency %s",
    async (currency) => {
      vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue({
        ...BUSINESS,
        currency,
      });
      renderBusinessHome();
      expect(
        await screen.findByText(
          testI18n.t("customer:businessHome.catalog.currencyUnavailable"),
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText(/CRC|US\$/)).not.toBeInTheDocument();
    },
  );
  it("does not show previous-tenant services while the next business loads", async () => {
    const view = renderBusinessHome();
    expect(await screen.findByText(PUBLIC_SERVICE.name)).toBeInTheDocument();
    vi.mocked(fetchBusinessPublicProfileBySlug).mockImplementationOnce(
      () => new Promise(() => undefined),
    );
    await act(async () => {
      await view.router.navigate("/another-business");
    });
    expect(screen.queryByText(PUBLIC_SERVICE.name)).not.toBeInTheDocument();
  });
  it("paginates forward and back and disables repeated navigation while loading", async () => {
    const cursor = { id: "cursor" } as unknown as NonNullable<
      Awaited<ReturnType<typeof fetchPublicServicePage>>["nextCursor"]
    >;
    vi.mocked(fetchPublicServicePage).mockResolvedValueOnce({
      ...SERVICE_PAGE,
      nextCursor: cursor,
      totalCount: 2,
    });
    let completePage: (
      page: Awaited<ReturnType<typeof fetchPublicServicePage>>,
    ) => void = () => undefined;
    vi.mocked(fetchPublicServicePage).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          completePage = resolve;
        }),
    );
    renderBusinessHome();
    await createPublicServiceCatalogPage().findCatalog();
    await createPublicServiceCatalogPage().clickNext();
    expect(
      screen.queryByRole("list", {
        name: testI18n.t("customer:businessHome.catalog.label"),
      }),
    ).not.toBeInTheDocument();
    expect(fetchPublicServicePage).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageCursor: cursor }),
    );
    await act(async () => {
      completePage({
        items: [{ ...PUBLIC_SERVICE, id: "second", name: "Second service" }],
        nextCursor: null,
        totalCount: 2,
      });
    });
    expect(await screen.findByText("Second service")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: testI18n.t("common:pagination.nextAction"),
      }),
    ).toBeDisabled();
    await createPublicServiceCatalogPage().clickPrevious();
    await waitFor(() =>
      expect(screen.getByText(PUBLIC_SERVICE.name)).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", {
        name: testI18n.t("common:pagination.previousAction"),
      }),
    ).toBeDisabled();
  });
});

it("KAN-113: shares the public profile request with CustomerLayout", async () => {
  vi.mocked(fetchBusinessPublicProfileBySlug).mockClear();
  vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(BUSINESS);
  vi.mocked(fetchPublicServicePage).mockResolvedValue(SERVICE_PAGE);
  renderRoutesWithProviders(customerRoutes, {
    initialPath: `/${BUSINESS.slug}`,
    session: SIGNED_OUT_SESSION,
  });
  expect(await screen.findByText(PUBLIC_SERVICE.name)).toBeInTheDocument();
  expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(1);
});

it("KAN-113: translates the catalog and configured price into English", async () => {
  await act(async () => {
    await testI18n.changeLanguage("en");
  });
  try {
    vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(BUSINESS);
    vi.mocked(fetchPublicServicePage).mockResolvedValue(SERVICE_PAGE);
    renderBusinessHome();
    expect(await screen.findByText(PUBLIC_SERVICE.name)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: testI18n.t("customer:businessHome.catalog.title"),
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("$25.00")).toBeInTheDocument();
  } finally {
    await act(async () => {
      await testI18n.changeLanguage("es");
    });
  }
});

it.each([false, true])(
  "KAN-113: nine-item policy scrolls and focuses after pagination, reduced motion=%s",
  async (reducedMotion) => {
    const originalScroll = HTMLElement.prototype.scrollIntoView;
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const previousMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: reducedMotion,
      media: "",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    try {
      const cursor = { id: "page-one-end" } as unknown as NonNullable<
        Awaited<ReturnType<typeof fetchPublicServicePage>>["nextCursor"]
      >;
      vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(BUSINESS);
      vi.mocked(fetchPublicServicePage)
        .mockResolvedValueOnce({
          ...SERVICE_PAGE,
          nextCursor: cursor,
          totalCount: 26,
        })
        .mockResolvedValueOnce({
          ...SERVICE_PAGE,
          items: [{ ...PUBLIC_SERVICE, id: "second", name: "Second service" }],
          totalCount: 26,
        });
      renderBusinessHome();
      await createPublicServiceCatalogPage().findCatalog();
      expect(fetchPublicServicePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ pageSize: 9, pageCursor: null }),
      );
      expect(scroll).not.toHaveBeenCalled();
      await createPublicServiceCatalogPage().clickNext();
      await screen.findByText("Second service");
      await waitFor(() =>
        expect(scroll).toHaveBeenCalledWith({
          behavior: reducedMotion ? "instant" : "smooth",
          block: "start",
        }),
      );
      expect(
        screen.getByRole("heading", {
          name: testI18n.t("customer:businessHome.catalog.title"),
        }),
      ).toHaveFocus();
      expect(
        screen
          .getByRole("list", {
            name: testI18n.t("customer:businessHome.catalog.label"),
          })
          .closest("[aria-busy]")
          ?.getAttribute("style"),
      ).not.toContain("min-height");
    } finally {
      window.matchMedia = previousMedia;
      HTMLElement.prototype.scrollIntoView = originalScroll;
    }
  },
);

it("KAN-113: an empty validated page can advance and return without losing pagination", async () => {
  const cursor = { id: "discarded-page-end" } as unknown as NonNullable<
    Awaited<ReturnType<typeof fetchPublicServicePage>>["nextCursor"]
  >;
  vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(BUSINESS);
  vi.mocked(fetchPublicServicePage).mockImplementation(
    async ({ pageCursor }) =>
      pageCursor
        ? { ...SERVICE_PAGE, nextCursor: null, totalCount: 10 }
        : { items: [], nextCursor: cursor, totalCount: 10 },
  );
  renderBusinessHome();
  const page = createPublicServiceCatalogPage();
  expect(
    await screen.findByText(
      testI18n.t("customer:businessHome.catalog.pageEmpty"),
    ),
  ).toBeVisible();
  await page.clickNext();
  await page.findCatalog();
  expect(fetchPublicServicePage).toHaveBeenLastCalledWith(
    expect.objectContaining({ pageCursor: cursor, pageSize: 9 }),
  );
  await page.clickPrevious();
  expect(
    await screen.findByText(
      testI18n.t("customer:businessHome.catalog.pageEmpty"),
    ),
  ).toBeVisible();
});
