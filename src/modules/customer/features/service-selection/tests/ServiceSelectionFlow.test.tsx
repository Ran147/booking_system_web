import { act, screen, waitFor } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import type { RouteObject } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BUSINESS_STATUS, USER_ROLE } from "@/domain";
import { RequireRole, type Session } from "@/modules/auth";
import { AuthContext } from "@/modules/auth/context/AuthContext";
import { AvailabilityPage } from "@/modules/customer/features/availability";
import { fetchBusinessPublicProfileBySlug } from "@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug";
import type * as FirebaseServices from "@/services/firebase";
import {
  CUSTOMER_SESSION,
  SIGNED_OUT_SESSION,
  renderRoutesWithProviders,
  testI18n,
} from "@/test-utils";
import type { PageCursor } from "@/types";
import { fetchBookableCatalog, fetchBookableService } from "../api";
import { createServiceSelectionFlowPage } from "./ServiceSelectionFlow.page";
import { fetchIsBusinessBookable } from "../api/fetchIsBusinessBookable";
import { BookingServiceDraftScope } from "../components/BookingServiceDraftScope";
import { ServiceSelectionPage } from "../components/ServiceSelectionPage/ServiceSelectionPage";

const availabilityMocks = vi.hoisted(() => ({
  context: vi.fn(),
  callFunction: vi.fn(),
}));
vi.mock("@/services/firebase", async (importOriginal) => ({
  ...(await importOriginal<typeof FirebaseServices>()),
  callFunction: availabilityMocks.callFunction,
}));
vi.mock(
  "@/modules/customer/features/availability/api/fetchBookingContext",
  () => ({ fetchBookingContext: availabilityMocks.context }),
);
vi.mock("@/modules/customer/layout/api/fetchBusinessPublicProfileBySlug");
vi.mock("../api/fetchBookableCatalog");
vi.mock("../api/fetchBookableService");
vi.mock("../api/fetchIsBusinessBookable");

const BUSINESS = {
  contactEmail: null,
  contactPhone: null,
  currency: "USD",
  description: null,
  id: "business-a",
  logoUrl: null,
  name: "Business",
  slug: "negocio-a",
  socialLinks: [],
  status: BUSINESS_STATUS.ACTIVE,
};
const OTHER = { ...BUSINESS, id: "business-b", slug: "negocio-b" };
const FIRST = {
  durationMinutes: 30,
  id: "service-a",
  name: "Servicio A",
  priceInCents: 2500,
};
const SECOND = { ...FIRST, id: "service-b", name: "Servicio B" };
const CATALOG = { items: [FIRST, SECOND], nextCursor: null, totalCount: 2 };
const DATE = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const COLLABORATOR_ID = "assigned-collaborator";
const OPEN = [{ opensAt: "00:00", closesAt: "23:59" }];
const HOURS = Object.fromEntries(
  [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ].map((day) => [day, OPEN]),
);
const setup = (
  path = "/negocio-a/book",
): ReturnType<typeof renderRoutesWithProviders> & {
  readonly changeSession: (session: Session) => void;
} => {
  let updateSession: (session: Session) => void = () => undefined;
  const SessionScope = (): ReactElement => {
    const [session, setSession] = useState<Session>(CUSTOMER_SESSION);
    updateSession = setSession;
    return (
      <AuthContext.Provider value={{ session }}>
        <RequireRole allowedRoles={[USER_ROLE.CLIENT, USER_ROLE.CUSTOMER]}>
          <BookingServiceDraftScope />
        </RequireRole>
      </AuthContext.Provider>
    );
  };
  const routes: RouteObject[] = [
    {
      path: "/:businessSlug",
      element: <SessionScope />,
      children: [
        { path: "book", element: <ServiceSelectionPage /> },
        { path: "book/:serviceId", element: <AvailabilityPage /> },
      ],
    },
    { path: "/sign-in", element: <p>Sign in destination</p> },
  ];
  const rendered = renderRoutesWithProviders(routes, {
    initialPath: path,
    session: CUSTOMER_SESSION,
  });
  return {
    ...rendered,
    changeSession: (session): void => updateSession(session),
  };
};
const expectAvailability = async (
  router: ReturnType<typeof setup>["router"],
  serviceId: string,
): Promise<void> => {
  await waitFor(() =>
    expect(router.state.location.pathname).toBe("/negocio-a/book/" + serviceId),
  );
  expect(
    await screen.findByRole("heading", {
      name: testI18n.t("customer:availability.title"),
    }),
  ).toBeVisible();
};
const returnFromAvailability = async (
  rendered: ReturnType<typeof setup>,
): Promise<void> => {
  await act(async () => {
    await rendered.router.navigate(
      "/negocio-a/book/" +
        FIRST.id +
        "?date=" +
        DATE +
        "&collaboratorId=" +
        COLLABORATOR_ID +
        "&startsAt=obsolete",
    );
  });
  await createServiceSelectionFlowPage().backToServices();
  await screen.findByRole("radio", { name: new RegExp(FIRST.name) });
};

describe("KAN-135: real booking route integration", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fetchBusinessPublicProfileBySlug).mockImplementation(
      async (slug) => (slug === OTHER.slug ? OTHER : BUSINESS),
    );
    vi.mocked(fetchBookableCatalog).mockResolvedValue(CATALOG);
    vi.mocked(fetchBookableService).mockImplementation(
      async (_businessId, serviceId) =>
        CATALOG.items.find((service) => service.id === serviceId) ?? null,
    );
    vi.mocked(fetchIsBusinessBookable).mockResolvedValue(true);
    availabilityMocks.context.mockImplementation(async (_slug, serviceId) => ({
      businessHours: HOURS,
      businessId: BUSINESS.id,
      currency: "USD",
      durationMinutes: 30,
      serviceId,
      serviceName: serviceId,
      timeZone: "UTC",
    }));
    availabilityMocks.callFunction.mockImplementation(
      async (_name, payload: { date: string }) => ({
        date: payload.date,
        timeZone: "UTC",
        slots: [
          {
            startsAt: payload.date + "T10:00:00Z",
            endsAt: payload.date + "T10:30:00Z",
          },
        ],
      }),
    );
  });

  it("AC-KAN-135-03/11: valid URL preselection reaches the existing availability route", async () => {
    const rendered = setup("/negocio-a/book?serviceId=" + FIRST.id);
    const page = createServiceSelectionFlowPage();
    expect(await page.step.findServiceOption(FIRST.name)).toBeChecked();
    await page.step.clickContinue();
    await expectAvailability(rendered.router, FIRST.id);
    expect(fetchBookableService).toHaveBeenCalledWith(BUSINESS.id, FIRST.id);
  });

  it.each(["not-existing", "other-business-service"])(
    "AC-KAN-135-05: invalid preselection %s never navigates",
    async (serviceId) => {
      const rendered = setup("/negocio-a/book?serviceId=" + serviceId);
      const page = createServiceSelectionFlowPage();
      await page.step.findServiceOption(FIRST.name);
      await page.step.clickContinue();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        testI18n.t("customer:serviceSelection.errors.unavailable"),
      );
      expect(rendered.router.state.location.pathname).toBe("/negocio-a/book");
      expect(fetchBookableService).toHaveBeenCalledWith(BUSINESS.id, serviceId);
    },
  );

  it("KAN-135: an off-page URL preselection resolves only its own service and announces it", async () => {
    vi.mocked(fetchBookableCatalog).mockResolvedValue({
      items: [SECOND],
      nextCursor: null,
      totalCount: 1,
    });
    const rendered = setup("/negocio-a/book?serviceId=" + FIRST.id);
    const page = createServiceSelectionFlowPage();
    expect(
      await screen.findByText(
        testI18n.t("customer:serviceSelection.selectedService", {
          name: FIRST.name,
        }),
      ),
    ).toBeVisible();
    expect(fetchBookableService).toHaveBeenCalledWith(BUSINESS.id, FIRST.id);
    await page.step.clickContinue();
    await expectAvailability(rendered.router, FIRST.id);
  });

  it("AC-KAN-135-09: return restores selection and only valid same-service date/collaborator", async () => {
    const rendered = setup();
    const page = createServiceSelectionFlowPage();
    await page.step.selectService(FIRST.name);
    await page.step.clickContinue();
    await expectAvailability(rendered.router, FIRST.id);
    await returnFromAvailability(rendered);
    expect(page.step.getServiceOption(FIRST.name)).toBeChecked();
    await page.step.clickContinue();
    await expectAvailability(rendered.router, FIRST.id);
    const search = new URLSearchParams(rendered.router.state.location.search);
    expect(search.get("collaboratorId")).toBe(COLLABORATOR_ID);
    expect(search.get("date")).toBe(DATE);
    expect(search.has("startsAt")).toBe(false);
  });

  it("AC-KAN-135-10: changing service discards collaborator, date and slot", async () => {
    const rendered = setup();
    const page = createServiceSelectionFlowPage();
    await page.step.selectService(FIRST.name);
    await page.step.clickContinue();
    await expectAvailability(rendered.router, FIRST.id);
    await returnFromAvailability(rendered);
    await page.step.selectService(SECOND.name);
    await page.step.clickContinue();
    await expectAvailability(rendered.router, SECOND.id);
    expect(rendered.router.state.location.search).toBe("");
  });

  it("KAN-135: switching away and back to the original service cannot resurrect old continuation", async () => {
    const rendered = setup();
    const page = createServiceSelectionFlowPage();
    await page.step.selectService(FIRST.name);
    await page.step.clickContinue();
    await expectAvailability(rendered.router, FIRST.id);
    await returnFromAvailability(rendered);
    await page.step.selectService(SECOND.name);
    await page.step.selectService(FIRST.name);
    await page.step.clickContinue();
    await expectAvailability(rendered.router, FIRST.id);
    expect(rendered.router.state.location.search).toBe("");
  });

  it("KAN-135: a new URL selection overrides an older in-memory draft", async () => {
    const rendered = setup();
    const page = createServiceSelectionFlowPage();
    await page.step.selectService(FIRST.name);
    await page.step.clickContinue();
    await expectAvailability(rendered.router, FIRST.id);
    await act(async () => {
      await rendered.router.navigate("/negocio-a/book?serviceId=" + SECOND.id);
    });
    expect(await page.step.findServiceOption(SECOND.name)).toBeChecked();
  });

  it("KAN-135: changing business discards the previous draft", async () => {
    const rendered = setup();
    const page = createServiceSelectionFlowPage();
    await page.step.selectService(FIRST.name);
    await act(async () => {
      await rendered.router.navigate("/" + OTHER.slug + "/book");
    });
    expect(await page.step.findServiceOption(FIRST.name)).not.toBeChecked();
    expect(fetchBookableCatalog).toHaveBeenLastCalledWith(
      expect.objectContaining({ businessId: OTHER.id }),
    );
  });

  it("KAN-135: changing customer discards selection and late validation cannot navigate", async () => {
    let resolveRead: (value: boolean) => void = () => undefined;
    vi.mocked(fetchIsBusinessBookable).mockImplementationOnce(
      () =>
        new Promise<boolean>((resolve) => {
          resolveRead = resolve;
        }),
    );
    const rendered = setup();
    const page = createServiceSelectionFlowPage();
    await page.step.selectService(FIRST.name);
    await page.step.clickContinue();
    await act(async () => {
      rendered.changeSession({
        ...CUSTOMER_SESSION,
        userId: "another-customer",
      });
    });
    expect(await page.step.findServiceOption(FIRST.name)).not.toBeChecked();
    await act(async () => {
      resolveRead(true);
    });
    expect(rendered.router.state.location.pathname).toBe("/negocio-a/book");
    expect(fetchBookableService).not.toHaveBeenCalled();
  });

  it("AC-KAN-135-12: sign-out returns to canonical sign-in and unmounts the selection", async () => {
    const rendered = setup();
    const page = createServiceSelectionFlowPage();
    await page.step.selectService(FIRST.name);
    await act(async () => {
      rendered.changeSession(SIGNED_OUT_SESSION);
    });
    await waitFor(() =>
      expect(rendered.router.state.location.pathname).toBe("/sign-in"),
    );
    expect(
      new URLSearchParams(rendered.router.state.location.search).get(
        "redirectTo",
      ),
    ).toBe("/negocio-a/book");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  it("KAN-135: returning from availability restores the cursor of an off-first-page selection", async () => {
    const cursor = { id: "cursor" } as unknown as PageCursor;
    vi.mocked(fetchBookableCatalog).mockImplementation(
      async ({ pageCursor }) =>
        pageCursor
          ? { items: [SECOND], nextCursor: null, totalCount: 2 }
          : { items: [FIRST], nextCursor: cursor, totalCount: 2 },
    );
    const rendered = setup();
    const page = createServiceSelectionFlowPage();
    await page.step.findServiceOption(FIRST.name);
    await page.step.clickNextPage();
    await page.step.selectService(SECOND.name);
    await page.step.clickContinue();
    await expectAvailability(rendered.router, SECOND.id);
    await page.backToServices();
    expect(await page.step.findServiceOption(SECOND.name)).toBeChecked();
  });
});
