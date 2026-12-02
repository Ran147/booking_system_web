import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FIREBASE_ERROR_CODE, ROUTE_PATH } from "@/constants";
import { BUSINESS_STATUS, SUBSCRIPTION_STATUS } from "@/domain";
import { renderRoutesWithProviders } from "@/test-utils/renderRoutesWithProviders";
import { SUPER_ADMIN_SESSION } from "@/test-utils/sessionFixtures";
import { testI18n } from "@/test-utils/testI18n";
import { createAdminDashboardScreenPage } from "./AdminDashboardScreen.page";
import { fetchPlatformMetrics } from "../api/fetchPlatformMetrics";
import { fetchSubscriptionAlerts } from "../api/fetchSubscriptionAlerts";
import { AdminDashboardPage } from "../components/AdminDashboardPage";
import { SUBSCRIPTION_ALERT_KIND } from "../constants/SubscriptionAlerts.constants";
import type { PlatformMetrics, SubscriptionAlertsPage } from "../models";

vi.mock("../api/fetchPlatformMetrics");
vi.mock("../api/fetchSubscriptionAlerts");

const EMPTY_ALERTS_PAGE: SubscriptionAlertsPage = {
  currency: "USD",
  expiringSoonCount: 0,
  hasMore: false,
  items: [],
  nextOffset: null,
  pastDueCount: 0,
  revenueAtRiskInCents: 0,
  totalCount: 0,
};

const MOCK_METRICS: PlatformMetrics = {
  activeBusinessesCount: 4,
  bookingStatusBreakdown: {
    cancelled: 4,
    completed: 30,
    confirmed: 12,
    noShow: 2,
    pending: 2,
  },
  businessStatusBreakdown: {
    active: 4,
    inactive: 1,
    pending: 1,
    rejected: 1,
    suspended: 1,
    total: 8,
  },
  computedAt: "2026-12-02T12:00:00.000Z",
  currency: "USD",
  monthlySeries: [
    {
      bookingsCount: 8,
      monthKey: "2026-07",
      newBusinessesCount: 1,
      revenueInCents: 2900,
    },
    {
      bookingsCount: 10,
      monthKey: "2026-08",
      newBusinessesCount: 1,
      revenueInCents: 5800,
    },
    {
      bookingsCount: 12,
      monthKey: "2026-09",
      newBusinessesCount: 2,
      revenueInCents: 7900,
    },
    {
      bookingsCount: 20,
      monthKey: "2026-10",
      newBusinessesCount: 2,
      revenueInCents: 10800,
    },
  ],
  planPerformance: [
    {
      activeBusinessesCount: 3,
      bookingsCount: 38,
      planId: "plan-pro",
      planName: "Plan Profesional",
      revenueInCents: 21500,
      totalBusinessesCount: 5,
    },
    {
      activeBusinessesCount: 1,
      bookingsCount: 12,
      planId: "plan-basic",
      planName: "Plan Básico",
      revenueInCents: 5900,
      totalBusinessesCount: 3,
    },
  ],
  topBusinesses: [
    {
      bookingsCount: 24,
      businessId: "biz-1",
      businessName: "Barbería Centro",
      planId: "plan-pro",
      planName: "Plan Profesional",
      revenueInCents: 14500,
      status: BUSINESS_STATUS.ACTIVE,
    },
    {
      bookingsCount: 12,
      businessId: "biz-2",
      businessName: "Estudio Norte",
      planId: "plan-basic",
      planName: "Plan Básico",
      revenueInCents: 5900,
      status: BUSINESS_STATUS.ACTIVE,
    },
  ],
  totalBookingsCount: 50,
  totalRevenueInCents: 27400,
};

const EMPTY_METRICS: PlatformMetrics = {
  activeBusinessesCount: 0,
  bookingStatusBreakdown: {
    cancelled: 0,
    completed: 0,
    confirmed: 0,
    noShow: 0,
    pending: 0,
  },
  businessStatusBreakdown: {
    active: 0,
    inactive: 0,
    pending: 0,
    rejected: 0,
    suspended: 0,
    total: 0,
  },
  computedAt: "2026-12-02T12:00:00.000Z",
  currency: "USD",
  monthlySeries: [],
  planPerformance: [],
  topBusinesses: [],
  totalBookingsCount: 0,
  totalRevenueInCents: 0,
};

const renderDashboard = (): void => {
  renderRoutesWithProviders(
    [
      {
        element: <AdminDashboardPage />,
        path: ROUTE_PATH.ADMIN.ROOT,
      },
      {
        element: <div data-testid="business-profile-target">Business</div>,
        path: `${ROUTE_PATH.ADMIN.ROOT}/${ROUTE_PATH.ADMIN.BUSINESSES}/:businessId`,
      },
    ],
    {
      initialPath: ROUTE_PATH.ADMIN.ROOT,
      session: SUPER_ADMIN_SESSION,
    },
  );
};

describe("AdminDashboardScreen (KAN-187)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchSubscriptionAlerts).mockResolvedValue(EMPTY_ALERTS_PAGE);
  });

  it("AC-KAN-187-01: displays active businesses, formatted simulated revenue, global bookings, and data storytelling", async () => {
    vi.mocked(fetchPlatformMetrics).mockResolvedValueOnce(MOCK_METRICS);
    renderDashboard();
    const dashboardPage = createAdminDashboardScreenPage();

    expect(await dashboardPage.findHeading()).toBeInTheDocument();
    expect(
      await dashboardPage.findKpiValue("active-businesses"),
    ).toHaveTextContent("4");
    expect(await dashboardPage.findKpiValue("total-revenue")).toHaveTextContent(
      /274[.,]00/,
    );
    expect(
      await dashboardPage.findKpiValue("total-bookings"),
    ).toHaveTextContent("50");
    expect(
      screen.getByText(testI18n.t("admin:dashboard.storytelling.eyebrow")),
    ).toBeInTheDocument();
    expect(screen.getByText("Barbería Centro")).toBeInTheDocument();
  });

  it("AC-KAN-187-02: refreshes tiles when updated platform metrics arrive on reload", async () => {
    vi.mocked(fetchPlatformMetrics)
      .mockResolvedValueOnce(MOCK_METRICS)
      .mockResolvedValueOnce({
        ...MOCK_METRICS,
        activeBusinessesCount: 5,
        totalRevenueInCents: 30300,
      });
    renderDashboard();
    const dashboardPage = createAdminDashboardScreenPage();

    expect(
      await dashboardPage.findKpiValue("active-businesses"),
    ).toHaveTextContent("4");

    await dashboardPage.clickRefresh();

    await waitFor(() => {
      expect(
        dashboardPage.queryKpiValue("active-businesses"),
      ).toHaveTextContent("5");
    });
    expect(dashboardPage.queryKpiValue("total-revenue")).toHaveTextContent(
      /303[.,]00/,
    );
  });

  it("AC-KAN-187-03: shows 0 and formatted zero revenue on an empty platform without error state", async () => {
    vi.mocked(fetchPlatformMetrics).mockResolvedValueOnce(EMPTY_METRICS);
    renderDashboard();
    const dashboardPage = createAdminDashboardScreenPage();

    expect(
      await dashboardPage.findKpiValue("active-businesses"),
    ).toHaveTextContent("0");
    expect(await dashboardPage.findKpiValue("total-revenue")).toHaveTextContent(
      /0[.,]00/,
    );
    expect(
      await dashboardPage.findKpiValue("total-bookings"),
    ).toHaveTextContent("0");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("AC-KAN-187-05: shows accessible loading placeholders while metrics are pending", async () => {
    vi.mocked(fetchPlatformMetrics).mockReturnValueOnce(
      new Promise<PlatformMetrics>(() => {}),
    );
    renderDashboard();
    const dashboardPage = createAdminDashboardScreenPage();

    expect(await dashboardPage.findLoadingRegion()).toBeInTheDocument();
    expect(
      dashboardPage.queryKpiValue("active-businesses"),
    ).not.toBeInTheDocument();
  });

  it("AC-KAN-187-06: shows network error with retry action and hides numbers when request fails", async () => {
    vi.mocked(fetchPlatformMetrics)
      .mockRejectedValueOnce(new Error("Network offline"))
      .mockResolvedValueOnce(MOCK_METRICS);
    renderDashboard();
    const dashboardPage = createAdminDashboardScreenPage();

    const alert = await dashboardPage.findAlert();
    expect(alert).toHaveTextContent(testI18n.t("common:errors.network"));
    expect(
      dashboardPage.queryKpiValue("active-businesses"),
    ).not.toBeInTheDocument();

    await dashboardPage.clickRetry();

    expect(
      await dashboardPage.findKpiValue("active-businesses"),
    ).toHaveTextContent("4");
  });

  it("AC-KAN-187-07: maps server permission-denied error to common:errors.permissionDenied", async () => {
    vi.mocked(fetchPlatformMetrics).mockRejectedValueOnce({
      code: FIREBASE_ERROR_CODE.FUNCTIONS_PERMISSION_DENIED,
    });
    renderDashboard();
    const dashboardPage = createAdminDashboardScreenPage();

    const alert = await dashboardPage.findAlert();
    expect(alert).toHaveTextContent(
      testI18n.t("common:errors.permissionDenied"),
    );
  });

  it("filters dashboard analytics by plan and timeframe and allows resetting filters", async () => {
    vi.mocked(fetchPlatformMetrics).mockResolvedValueOnce(MOCK_METRICS);
    renderDashboard();
    const dashboardPage = createAdminDashboardScreenPage();

    expect(
      await dashboardPage.findKpiValue("active-businesses"),
    ).toHaveTextContent("4");

    await dashboardPage.selectPlanFilter("plan-basic");

    expect(
      await dashboardPage.findKpiValue("active-businesses"),
    ).toHaveTextContent("1");
    expect(
      await dashboardPage.findKpiValue("total-bookings"),
    ).toHaveTextContent("12");
    expect(screen.queryByText("Barbería Centro")).not.toBeInTheDocument();
    expect(screen.getByText("Estudio Norte")).toBeInTheDocument();

    await dashboardPage.clickResetFilters();

    expect(
      await dashboardPage.findKpiValue("active-businesses"),
    ).toHaveTextContent("4");

    await dashboardPage.switchTrendMetricTab(
      testI18n.t("admin:dashboard.charts.trend.bookingsSeriesLabel"),
    );
    await dashboardPage.selectTimeframeFilter("30d");

    expect(
      await dashboardPage.findKpiValue("total-bookings"),
    ).toHaveTextContent("20");
  });
});

describe("AdminDashboardScreen subscription alerts (KAN-188)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchPlatformMetrics).mockResolvedValue(MOCK_METRICS);
  });

  it("AC-KAN-188-01, AC-KAN-188-02, AC-KAN-188-03: renders past_due alerts before expiring soon alerts, formats dates, and navigates to the business profile", async () => {
    const user = userEvent.setup();
    vi.mocked(fetchSubscriptionAlerts).mockResolvedValueOnce({
      currency: "USD",
      expiringSoonCount: 1,
      hasMore: false,
      items: [
        {
          alertKind: SUBSCRIPTION_ALERT_KIND.PAST_DUE,
          businessId: "biz-past-due",
          businessName: "Spa Mora",
          currentPeriodEndsAt: null,
          daysRemaining: null,
          monthlyRevenueAtRiskInCents: 4900,
          planId: "plan-pro",
          planName: "Plan Profesional",
          status: SUBSCRIPTION_STATUS.PAST_DUE,
          timeZone: "America/Costa_Rica",
        },
        {
          alertKind: SUBSCRIPTION_ALERT_KIND.EXPIRING_SOON,
          businessId: "biz-expiring",
          businessName: "Clínica Norte",
          currentPeriodEndsAt: "2026-12-05T15:00:00.000Z",
          daysRemaining: 3,
          monthlyRevenueAtRiskInCents: 1900,
          planId: "plan-basic",
          planName: "Plan Básico",
          status: SUBSCRIPTION_STATUS.ACTIVE,
          timeZone: "America/Costa_Rica",
        },
      ],
      nextOffset: null,
      pastDueCount: 1,
      revenueAtRiskInCents: 6800,
      totalCount: 2,
    });

    renderDashboard();

    expect(await screen.findByText("Spa Mora")).toBeInTheDocument();
    expect(screen.getByText("Clínica Norte")).toBeInTheDocument();
    expect(
      screen.getByText(testI18n.t("admin:dashboard.alerts.pastDue")),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        testI18n.t("admin:dashboard.alerts.daysRemaining", { count: 3 }),
      ),
    ).toBeInTheDocument();

    const profileLinks = screen.getAllByRole("link", {
      name: testI18n.t("admin:dashboard.alerts.openBusinessProfile"),
    });
    expect(profileLinks[0]).toHaveAttribute(
      "href",
      "/admin/businesses/biz-past-due",
    );

    const firstProfileLink = profileLinks[0];
    if (!firstProfileLink) {
      throw new Error("Expected first profile link to exist");
    }
    await user.click(firstProfileLink);
    expect(
      await screen.findByTestId("business-profile-target"),
    ).toBeInTheDocument();
  });

  it("AC-KAN-188-05: shows empty alerts message when no subscriptions match", async () => {
    vi.mocked(fetchSubscriptionAlerts).mockResolvedValueOnce(EMPTY_ALERTS_PAGE);

    renderDashboard();

    expect(
      await screen.findByText(testI18n.t("admin:dashboard.alerts.empty")),
    ).toBeInTheDocument();
  });

  it("AC-KAN-188-06: displays total count and lets super admin expand and paginate through alerts", async () => {
    const user = userEvent.setup();
    vi.mocked(fetchSubscriptionAlerts)
      .mockResolvedValueOnce({
        currency: "USD",
        expiringSoonCount: 0,
        hasMore: true,
        items: Array.from({ length: 5 }, (_unused, index) => ({
          alertKind: SUBSCRIPTION_ALERT_KIND.PAST_DUE,
          businessId: `biz-${index + 1}`,
          businessName: `Negocio Alerta ${index + 1}`,
          currentPeriodEndsAt: null,
          daysRemaining: null,
          monthlyRevenueAtRiskInCents: 1900,
          planId: "plan-basic",
          planName: "Plan Básico",
          status: SUBSCRIPTION_STATUS.PAST_DUE,
          timeZone: "UTC",
        })),
        nextOffset: 5,
        pastDueCount: 7,
        revenueAtRiskInCents: 13300,
        totalCount: 7,
      })
      .mockResolvedValueOnce({
        currency: "USD",
        expiringSoonCount: 0,
        hasMore: false,
        items: Array.from({ length: 7 }, (_unused, index) => ({
          alertKind: SUBSCRIPTION_ALERT_KIND.PAST_DUE,
          businessId: `biz-${index + 1}`,
          businessName: `Negocio Alerta ${index + 1}`,
          currentPeriodEndsAt: null,
          daysRemaining: null,
          monthlyRevenueAtRiskInCents: 1900,
          planId: "plan-basic",
          planName: "Plan Básico",
          status: SUBSCRIPTION_STATUS.PAST_DUE,
          timeZone: "UTC",
        })),
        nextOffset: null,
        pastDueCount: 7,
        revenueAtRiskInCents: 13300,
        totalCount: 7,
      });

    renderDashboard();

    expect(await screen.findByText("Negocio Alerta 1")).toBeInTheDocument();
    const viewAllButton = screen.getByRole("button", {
      name: testI18n.t("admin:dashboard.alerts.viewAll", { total: 7 }),
    });
    await user.click(viewAllButton);

    expect(await screen.findByText("Negocio Alerta 7")).toBeInTheDocument();
  });

  it("AC-KAN-188-07: shows network error with retry in alerts section while KPI tiles remain visible", async () => {
    const user = userEvent.setup();
    vi.mocked(fetchSubscriptionAlerts)
      .mockRejectedValueOnce(new Error("Alerts network down"))
      .mockResolvedValueOnce(EMPTY_ALERTS_PAGE);

    renderDashboard();
    const dashboardPage = createAdminDashboardScreenPage();

    expect(
      await dashboardPage.findKpiValue("active-businesses"),
    ).toHaveTextContent("4");
    const alertBox = await screen.findByRole("alert");
    expect(alertBox).toHaveTextContent(testI18n.t("common:errors.network"));

    await user.click(
      screen.getByRole("button", {
        name: testI18n.t("admin:dashboard.alerts.retry"),
      }),
    );

    expect(
      await screen.findByText(testI18n.t("admin:dashboard.alerts.empty")),
    ).toBeInTheDocument();
  });
});
