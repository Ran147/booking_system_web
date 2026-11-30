import { waitFor } from "@testing-library/react";
import { FirebaseError } from "firebase/app";
import type { RouteObject } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CURRENCY_CODE,
  ERROR_MESSAGE_KEY,
  FIREBASE_ERROR_CODE,
  ROUTE_PATH,
} from "@/constants";
import { BOOKING_STATUS, BUSINESS_STATUS, CUSTOMER_STATUS } from "@/domain";
import { fetchBusinessGate } from "@/modules/business/layout/api/fetchBusinessGate";
import { renderRoutesWithProviders, SUBSCRIBER_SESSION } from "@/test-utils";
import { testI18n } from "@/test-utils/testI18n";
import type { PageCursor } from "@/types";
import { formatDateTime, formatPrice } from "@/utils";
import { createCustomerProfileScreen } from "./CustomerProfileScreen.page";
import { fetchCustomerBookingsPage } from "../api/fetchCustomerBookingsPage";
import { fetchCustomerDetail } from "../api/fetchCustomerDetail";
import { fetchCustomerMetrics } from "../api/fetchCustomerMetrics";
import type { CustomerBookingItem, CustomerDetail } from "../models";
import { CustomerProfilePage } from "../pages/CustomerProfilePage";

vi.mock("../api/fetchCustomerDetail", () => ({
  fetchCustomerDetail: vi.fn(),
}));
vi.mock("../api/fetchCustomerBookingsPage", () => ({
  fetchCustomerBookingsPage: vi.fn(),
}));
vi.mock("../api/fetchCustomerMetrics", () => ({
  fetchCustomerMetrics: vi.fn(),
}));
// The notes have their own tests (CustomerNotesScreen.test.tsx).
vi.mock("../api/fetchCustomerNotesPage", () => ({
  fetchCustomerNotesPage: vi.fn(() =>
    Promise.resolve({ items: [], nextCursor: null, totalCount: 0 }),
  ),
}));
vi.mock("@/modules/business/layout/api/fetchBusinessGate", () => ({
  fetchBusinessGate: vi.fn(),
}));

const BUSINESS_TIME_ZONE = "America/Mexico_City";
const PROFILE_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMER_DETAIL}`;
const ANA_PATH = `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}/customer-ana`;
const profileRoutes: RouteObject[] = [
  { element: <CustomerProfilePage />, path: PROFILE_PATH },
];

const ANA: CustomerDetail = {
  email: "ana@demo.test",
  fullName: "Ana Perez",
  hasAccount: true,
  id: "customer-ana",
  phone: "+506 8888 0000",
  status: CUSTOMER_STATUS.ACTIVE,
};

const CUT: CustomerBookingItem = {
  id: "booking-1",
  priceInCents: 500000,
  serviceName: "Corte clásico",
  startsAt: new Date("2026-11-20T15:00:00.000Z"),
  status: BOOKING_STATUS.COMPLETED,
};

const WHITESPACE_PATTERN = /\s/g;

const NEXT_CURSOR = { id: "booking-1" } as unknown as PageCursor;

const renderProfile = (): ReturnType<typeof createCustomerProfileScreen> => {
  renderRoutesWithProviders(profileRoutes, {
    initialPath: ANA_PATH,
    session: SUBSCRIBER_SESSION,
  });
  return createCustomerProfileScreen();
};

describe("CustomerProfilePage (KAN-90)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchBusinessGate).mockResolvedValue({
      currency: null,
      name: "Salon Central",
      rejectionReason: null,
      signedUpAt: null,
      status: BUSINESS_STATUS.ACTIVE,
      timeZone: BUSINESS_TIME_ZONE,
    });
    vi.mocked(fetchCustomerDetail).mockResolvedValue(ANA);
    vi.mocked(fetchCustomerBookingsPage).mockResolvedValue({
      items: [CUT],
      nextCursor: NEXT_CURSOR,
    });
    vi.mocked(fetchCustomerMetrics).mockResolvedValue({
      cancelledCount: 2,
      lastVisitAt: CUT.startsAt,
      noShowCount: 1,
      totalCount: 7,
    });
  });

  it("AC-KAN-90-01: shows the basic data, status, account and the bookings in the business time zone and currency", async () => {
    const profile = renderProfile();

    expect(await profile.findText("Ana Perez")).toBeInTheDocument();
    expect(await profile.findText("+506 8888 0000")).toBeInTheDocument();
    expect(await profile.findText("ana@demo.test")).toBeInTheDocument();
    expect(
      await profile.findCustomerStatus(CUSTOMER_STATUS.ACTIVE),
    ).toBeInTheDocument();
    expect(await profile.findAccountBadge(true)).toBeInTheDocument();
    expect(await profile.findText("Corte clásico")).toBeInTheDocument();
    expect(
      // Intl separates the amount with a no-break space; the screen text is
      // normalized to plain spaces.
      await profile.findText(
        formatPrice(500000, "CRC", testI18n.language).replace(
          WHITESPACE_PATTERN,
          " ",
        ),
      ),
    ).toBeInTheDocument();
    expect(
      await profile.findBookingStatus(BOOKING_STATUS.COMPLETED),
    ).toBeInTheDocument();
    // The row and the last visit show the same date, in the business zone.
    expect(
      await profile.findAllText(
        formatDateTime(CUT.startsAt, BUSINESS_TIME_ZONE, testI18n.language),
      ),
    ).toHaveLength(2);
    expect(fetchCustomerDetail).toHaveBeenCalledWith(
      SUBSCRIBER_SESSION.businessId,
      "customer-ana",
    );
  });

  it("AC-KAN-90-01: shows the prices in the currency of the business (D4)", async () => {
    vi.mocked(fetchBusinessGate).mockResolvedValue({
      currency: CURRENCY_CODE.MXN,
      name: "Salon Central",
      rejectionReason: null,
      signedUpAt: null,
      status: BUSINESS_STATUS.ACTIVE,
      timeZone: BUSINESS_TIME_ZONE,
    });
    const profile = renderProfile();

    expect(
      await profile.findText(
        formatPrice(500000, CURRENCY_CODE.MXN, testI18n.language).replace(
          WHITESPACE_PATTERN,
          " ",
        ),
      ),
    ).toBeInTheDocument();
  });

  it("AC-KAN-90-02: shows total, cancelled, no-show and the last visit", async () => {
    const profile = renderProfile();
    const lastVisit = formatDateTime(
      CUT.startsAt,
      BUSINESS_TIME_ZONE,
      testI18n.language,
    );

    expect(await profile.findMetricCard("total")).toHaveTextContent("7");
    expect(await profile.findMetricCard("cancelled")).toHaveTextContent("2");
    expect(await profile.findMetricCard("noShow")).toHaveTextContent("1");
    await waitFor(async () => {
      expect(await profile.findMetricCard("lastVisit")).toHaveTextContent(
        lastVisit,
      );
    });
  });

  it("AC-KAN-90-03: a customer that is not in this business shows not found and no data", async () => {
    vi.mocked(fetchCustomerDetail).mockResolvedValue(null);
    const profile = renderProfile();

    expect(
      await profile.findErrorMessage(ERROR_MESSAGE_KEY.NOT_FOUND),
    ).toBeInTheDocument();
    expect(fetchCustomerBookingsPage).not.toHaveBeenCalled();
    expect(fetchCustomerMetrics).not.toHaveBeenCalled();
  });

  it("AC-KAN-90-04: a network failure loading the customer shows the network error and retry loads it", async () => {
    vi.mocked(fetchCustomerDetail).mockRejectedValueOnce(
      new FirebaseError(FIREBASE_ERROR_CODE.UNAVAILABLE, "offline"),
    );
    const profile = renderProfile();

    expect(
      await profile.findErrorMessage(ERROR_MESSAGE_KEY.NETWORK),
    ).toBeInTheDocument();

    await profile.clickRetry();

    expect(await profile.findText("Ana Perez")).toBeInTheDocument();
  });

  it("AC-KAN-90-04: a network failure loading the history shows the network error with retry", async () => {
    vi.mocked(fetchCustomerBookingsPage).mockRejectedValueOnce(
      new FirebaseError(FIREBASE_ERROR_CODE.UNAVAILABLE, "offline"),
    );
    const profile = renderProfile();

    expect(
      await profile.findErrorMessage(ERROR_MESSAGE_KEY.NETWORK),
    ).toBeInTheDocument();

    await profile.clickRetry();

    expect(await profile.findText("Corte clásico")).toBeInTheDocument();
  });

  it("AC-KAN-90-05: a customer without bookings shows the empty history, zero counters and no visits", async () => {
    vi.mocked(fetchCustomerBookingsPage).mockResolvedValue({
      items: [],
      nextCursor: null,
    });
    vi.mocked(fetchCustomerMetrics).mockResolvedValue({
      cancelledCount: 0,
      lastVisitAt: null,
      noShowCount: 0,
      totalCount: 0,
    });
    const profile = renderProfile();

    expect(await profile.findNoBookings()).toBeInTheDocument();
    expect(await profile.findMetricCard("total")).toHaveTextContent("0");
    expect(await profile.findNoVisits()).toBeInTheDocument();
  });

  it("AC-KAN-90-06: the next page asks the server from the cursor while the total counts every booking", async () => {
    const profile = renderProfile();
    await profile.findText("Corte clásico");

    expect(
      await profile.findText(
        testI18n.t("common:pagination.summary", { count: 7, pageNumber: 1 }),
      ),
    ).toBeInTheDocument();

    await profile.clickNextPage();

    await waitFor(() => {
      expect(
        vi.mocked(fetchCustomerBookingsPage).mock.calls.at(-1)?.[0].pageCursor,
      ).toBe(NEXT_CURSOR);
    });
  });
});
