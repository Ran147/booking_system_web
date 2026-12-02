import { act, screen, waitFor } from "@testing-library/react";
import { Outlet, type RouteObject } from "react-router";
import {
  BUSINESS_STATUS,
  SOCIAL_NETWORK,
  type BusinessPublicProfile,
} from "@/domain";
import { CustomerLayout } from "@/modules/customer/layout/CustomerLayout";
import { fetchBusinessPublicProfileBySlug } from "@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug";
import {
  renderRoutesWithProviders,
  SIGNED_OUT_SESSION,
  testI18n,
} from "@/test-utils";
import { BusinessInformationSection } from "../components/BusinessInformationSection";
import { createBusinessHomePage } from "./BusinessHomePage.page";

vi.mock("@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug");

const BUSINESS_PROFILE = {
  contactEmail: "contacto@negocio.test",
  contactPhone: "+506 2222-3333",
  description: "Atención personalizada para toda la familia.",
  id: "business-id",
  logoUrl: "https://example.test/logo.webp",
  name: "Negocio con un nombre público amplio y descriptivo",
  slug: "negocio-real",
  socialLinks: [
    {
      network: SOCIAL_NETWORK.INSTAGRAM,
      url: "https://instagram.com/negocio-real",
    },
  ],
  status: BUSINESS_STATUS.ACTIVE,
} satisfies BusinessPublicProfile;

const ROUTES: RouteObject[] = [
  {
    children: [{ element: <BusinessInformationSection />, index: true }],
    element: <CustomerLayout />,
    path: "/:businessSlug",
  },
];

const renderBusinessHome = (
  initialPath = `/${BUSINESS_PROFILE.slug}`,
): void => {
  renderRoutesWithProviders(ROUTES, {
    initialPath,
    session: SIGNED_OUT_SESSION,
  });
};

describe("BusinessHomePage", () => {
  beforeEach(() => {
    vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue(
      BUSINESS_PROFILE,
    );
  });

  it("KAN-112: shows public identity from the profile loaded once by CustomerLayout", async () => {
    renderBusinessHome();
    const page = createBusinessHomePage();

    expect(
      await screen.findByText(BUSINESS_PROFILE.description),
    ).toBeInTheDocument();
    expect(page.getInformationHeading()).toBeInTheDocument();
    expect(page.getBusinessLogo(BUSINESS_PROFILE.name)).toHaveAttribute(
      "src",
      BUSINESS_PROFILE.logoUrl,
    );
    expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("main")).not.toContainElement(
      page.getBusinessLogo(BUSINESS_PROFILE.name),
    );
  });

  it("KAN-112: hides optional logo and description without placeholders", async () => {
    vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue({
      ...BUSINESS_PROFILE,
      description: null,
      logoUrl: null,
    });

    renderBusinessHome();
    const page = createBusinessHomePage();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: testI18n.t("customer:businessHome.business.informationTitle"),
      }),
    ).toBeInTheDocument();
    expect(page.queryBusinessLogo()).not.toBeInTheDocument();
    expect(
      screen.queryByText(BUSINESS_PROFILE.description),
    ).not.toBeInTheDocument();
  });

  it.each([BUSINESS_STATUS.INACTIVE, BUSINESS_STATUS.SUSPENDED])(
    "KAN-112: keeps a %s business visible with an unavailable notice",
    async (status) => {
      vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue({
        ...BUSINESS_PROFILE,
        status,
      });

      renderBusinessHome();
      const page = createBusinessHomePage();

      expect(
        await screen.findByText(BUSINESS_PROFILE.name),
      ).toBeInTheDocument();
      expect(page.getUnavailableStatus()).toHaveTextContent(
        testI18n.t("customer:layout.business.unavailable"),
      );
    },
  );

  it("KAN-112: normalizes an uppercase slug before querying the business", async () => {
    renderBusinessHome("/NEGOCIO-REAL");

    expect(await screen.findByText(BUSINESS_PROFILE.name)).toBeInTheDocument();
    expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledWith(
      BUSINESS_PROFILE.slug,
    );
  });

  it.each([
    "/NEGOCIO-REAL?source=public#horarios",
    "/%4EEGOCIO-REAL?source=public#horarios",
  ])(
    "AC-KAN-112-08: preserves query and fragment when normalizing %s",
    async (initialPath) => {
      const { router } = renderRoutesWithProviders(ROUTES, {
        initialPath,
        session: SIGNED_OUT_SESSION,
      });
      await screen.findByText(BUSINESS_PROFILE.description);
      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/negocio-real"),
      );
      expect(router.state.location.search).toBe("?source=public");
      expect(router.state.location.hash).toBe("#horarios");
      expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledExactlyOnceWith(
        "negocio-real",
      );
    },
  );

  it("KAN-112: displays split opening ranges, closed days and the business timezone from the single profile query", async () => {
    vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue({
      ...BUSINESS_PROFILE,
      businessHours: {
        monday: [
          { opensAt: "09:00", closesAt: "12:00" },
          { opensAt: "13:00", closesAt: "18:00" },
        ],
        sunday: [],
      },
      timeZone: "America/Costa_Rica",
    });
    renderBusinessHome();
    await screen.findByRole("heading", {
      level: 1,
      name: testI18n.t("customer:businessHome.business.informationTitle"),
    });
    const page = createBusinessHomePage();
    expect(page.getDayHours("lunes")).toHaveTextContent("9:00 - 12:00");
    expect(page.getDayHours("lunes")).toHaveTextContent("13:00 - 18:00");
    expect(page.getDayHours("domingo")).toHaveTextContent(
      testI18n.t("customer:businessHome.hours.closed"),
    );
    expect(page.getHoursSection()).toHaveTextContent("America/Costa_Rica");
    expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(1);
  });

  it.each([
    { businessHours: undefined, timeZone: undefined },
    { businessHours: null, timeZone: "Europe/Madrid" },
    {
      businessHours: { monday: [{ opensAt: "09:00", closesAt: "12:00" }] },
      timeZone: null,
    },
  ])(
    "KAN-112: does not fabricate hours when schedule or timezone is missing %j",
    async (schedule) => {
      vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue({
        ...BUSINESS_PROFILE,
        ...schedule,
      });
      renderBusinessHome();
      expect(
        await screen.findByText(
          testI18n.t("customer:businessHome.hours.unavailable"),
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText("lunes")).not.toBeInTheDocument();
      expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(1);
    },
  );

  it("KAN-112: localizes the complete schedule in English", async () => {
    await testI18n.changeLanguage("en");
    try {
      vi.mocked(fetchBusinessPublicProfileBySlug).mockResolvedValue({
        ...BUSINESS_PROFILE,
        businessHours: { monday: [{ opensAt: "09:00", closesAt: "17:00" }] },
        timeZone: "America/New_York",
      });
      renderBusinessHome();
      await screen.findByRole("heading", {
        level: 1,
        name: testI18n.t("customer:businessHome.business.informationTitle"),
      });
      const page = createBusinessHomePage();
      expect(page.getDayHours("Monday")).toHaveTextContent(
        /9:00.*AM.*5:00.*PM/,
      );
      expect(page.getDayHours("Sunday")).toHaveTextContent("Closed");
      expect(page.getHoursSection()).toHaveTextContent(
        "Time zone: America/New_York",
      );
    } finally {
      await testI18n.changeLanguage("es");
    }
  });

  it("KAN-112: replaces the schedule when navigating to a different business without reusing another tenant's data", async () => {
    const secondProfile = {
      ...BUSINESS_PROFILE,
      id: "second-business",
      slug: "second-business",
      name: "Second business",
      businessHours: { monday: [{ opensAt: "14:00", closesAt: "19:00" }] },
      timeZone: "Europe/Madrid",
    };
    vi.mocked(fetchBusinessPublicProfileBySlug).mockImplementation(
      async (slug) =>
        slug === secondProfile.slug
          ? secondProfile
          : {
              ...BUSINESS_PROFILE,
              businessHours: {
                monday: [{ opensAt: "09:00", closesAt: "12:00" }],
              },
              timeZone: "America/Costa_Rica",
            },
    );
    const { router } = renderRoutesWithProviders(ROUTES, {
      initialPath: `/${BUSINESS_PROFILE.slug}`,
      session: SIGNED_OUT_SESSION,
    });
    await screen.findByRole("heading", {
      level: 1,
      name: testI18n.t("customer:businessHome.business.informationTitle"),
    });
    expect(createBusinessHomePage().getHoursSection()).toHaveTextContent(
      "America/Costa_Rica",
    );
    await act(async () => {
      await router.navigate(`/${secondProfile.slug}`);
    });
    await screen.findByRole("link", {
      name: testI18n.t("customer:layout.navbar.businessHomeLabel", {
        businessName: secondProfile.name,
      }),
    });
    const section = createBusinessHomePage().getHoursSection();
    expect(section).toHaveTextContent("Europe/Madrid");
    expect(section).not.toHaveTextContent("America/Costa_Rica");
    expect(createBusinessHomePage().getDayHours("lunes")).toHaveTextContent(
      "14:00 - 19:00",
    );
    expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(2);
  });

  it("KAN-112: avoids duplicate home identity and status when an integrated layout owns them", async () => {
    const profile = { ...BUSINESS_PROFILE, status: BUSINESS_STATUS.SUSPENDED };
    renderRoutesWithProviders(
      [
        {
          path: "/:businessSlug",
          element: (
            <>
              <header>{profile.name}</header>
              <p role="status">
                {testI18n.t("customer:businessHome.business.unavailable")}
              </p>
              <Outlet
                context={{
                  businessProfile: profile,
                  hasBusinessIdentityInHeader: true,
                  hasUnavailableNoticeInLayout: true,
                }}
              />
            </>
          ),
          children: [{ index: true, element: <BusinessInformationSection /> }],
        },
      ],
      { initialPath: `/${profile.slug}`, session: SIGNED_OUT_SESSION },
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: testI18n.t("customer:businessHome.business.informationTitle"),
      }),
    ).toBeInTheDocument();
    expect(
      createBusinessHomePage().queryBusinessLogo(),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(profile.name)).toHaveLength(1);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(fetchBusinessPublicProfileBySlug).not.toHaveBeenCalled();
  });

  it("KAN-112: retains retry and public information after a failed profile request", async () => {
    vi.mocked(fetchBusinessPublicProfileBySlug)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(BUSINESS_PROFILE);
    renderBusinessHome();
    await screen.findByRole("alert");
    await createBusinessHomePage().clickRetry();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          level: 1,
          name: testI18n.t("customer:businessHome.business.informationTitle"),
        }),
      ).toBeInTheDocument(),
    );
    expect(fetchBusinessPublicProfileBySlug).toHaveBeenCalledTimes(2);
  });
});
