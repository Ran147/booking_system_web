import { waitFor, within } from "@testing-library/react";
import { FirebaseError } from "firebase/app";
import {
  FunctionsError,
  type FunctionsErrorCodeCore,
} from "firebase/functions";
import type { RouteObject } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ARIA_ROLE,
  CURRENCY_CODE,
  ERROR_MESSAGE_KEY,
  FIREBASE_ERROR_CODE,
  ROUTE_PATH,
} from "@/constants";
import {
  BOOKING_STATUS,
  BUSINESS_STATUS,
  CUSTOMER_STATUS,
  type BusinessStatus,
} from "@/domain";
import { fetchBusinessGate } from "@/modules/business/layout/api/fetchBusinessGate";
import { renderRoutesWithProviders, SUBSCRIBER_SESSION } from "@/test-utils";
import { testI18n } from "@/test-utils/testI18n";
import type { PageCursor } from "@/types";
import { formatDateTime, formatPrice } from "@/utils";
import { createCustomerProfileScreen } from "./CustomerProfileScreen.page";
import { changeCustomerStatus } from "../api/changeCustomerStatus";
import { fetchCustomerBookingsPage } from "../api/fetchCustomerBookingsPage";
import { fetchCustomerDetail } from "../api/fetchCustomerDetail";
import { fetchCustomerMetrics } from "../api/fetchCustomerMetrics";
import { CHANGE_CUSTOMER_STATUS_ERROR_REASON } from "../constants";
import type { CustomerBookingItem, CustomerDetail } from "../models";
import { CustomerProfilePage } from "../pages/CustomerProfilePage";

vi.mock("../api/changeCustomerStatus", () => ({
  changeCustomerStatus: vi.fn(),
}));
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

describe("CustomerProfilePage block a customer (KAN-93)", () => {
  const BLOCK_NOTE = "No se presentó tres veces";

  const mockBusinessStatus = (status: BusinessStatus): void => {
    vi.mocked(fetchBusinessGate).mockResolvedValue({
      currency: null,
      name: "Salon Central",
      rejectionReason: null,
      signedUpAt: null,
      status,
      timeZone: BUSINESS_TIME_ZONE,
    });
  };

  const rejectBlockWith = (
    code: FunctionsErrorCodeCore,
    reason?: string,
  ): void => {
    vi.mocked(changeCustomerStatus).mockRejectedValue(
      new FunctionsError(code, code, reason ? { reason } : undefined),
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockBusinessStatus(BUSINESS_STATUS.ACTIVE);
    vi.mocked(fetchCustomerDetail).mockResolvedValue(ANA);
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
    vi.mocked(changeCustomerStatus).mockResolvedValue({
      customerId: ANA.id,
      status: CUSTOMER_STATUS.BLOCKED,
    });
  });

  it("AC-KAN-93-01: blocks the customer with the note and shows the blocked status", async () => {
    const profile = renderProfile();
    await profile.openBlockDialog();
    await profile.typeBlockNote(BLOCK_NOTE);
    vi.mocked(fetchCustomerDetail).mockResolvedValue({
      ...ANA,
      status: CUSTOMER_STATUS.BLOCKED,
    });

    await profile.confirmBlock();

    expect(changeCustomerStatus).toHaveBeenCalledWith({
      businessId: SUBSCRIBER_SESSION.businessId,
      customerId: ANA.id,
      note: BLOCK_NOTE,
      status: CUSTOMER_STATUS.BLOCKED,
    });
    expect(
      await profile.findCustomerStatus(CUSTOMER_STATUS.BLOCKED),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(profile.queryBlockDialog()).toBeNull();
    });
    // A blocked customer is not offered "Block" again.
    expect(profile.queryBlockAction()).toBeNull();
  });

  it("AC-KAN-93-03: an empty note shows validation:required and blocks nobody", async () => {
    const profile = renderProfile();
    await profile.openBlockDialog();
    await profile.typeBlockNote("   ");

    await profile.confirmBlock();

    expect(
      await profile.findText(testI18n.t("validation:required")),
    ).toBeInTheDocument();
    expect(changeCustomerStatus).not.toHaveBeenCalled();
  });

  it.each([BUSINESS_STATUS.INACTIVE, BUSINESS_STATUS.SUSPENDED])(
    "AC-KAN-93-04: a %s business sees the block action disabled",
    async (status) => {
      mockBusinessStatus(status);
      const profile = renderProfile();

      await waitFor(async () => {
        expect(await profile.findBlockAction()).toBeDisabled();
      });
    },
  );

  it("AC-KAN-93-04: when the business turns read-only with the dialog open, errors.readOnly is shown", async () => {
    rejectBlockWith(
      "failed-precondition",
      CHANGE_CUSTOMER_STATUS_ERROR_REASON.BUSINESS_READ_ONLY,
    );
    const profile = renderProfile();
    await profile.openBlockDialog();
    await profile.typeBlockNote(BLOCK_NOTE);

    await profile.confirmBlock();

    expect(
      await profile.findText(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
  });

  it("AC-KAN-93-05: a network failure keeps the dialog open with the note and the customer active", async () => {
    rejectBlockWith("internal");
    const profile = renderProfile();
    await profile.openBlockDialog();
    await profile.typeBlockNote(BLOCK_NOTE);

    await profile.confirmBlock();

    expect(
      await profile.findErrorMessage(ERROR_MESSAGE_KEY.NETWORK),
    ).toBeInTheDocument();
    expect(profile.getBlockNote()).toHaveValue(BLOCK_NOTE);
    expect(
      await profile.findCustomerStatus(CUSTOMER_STATUS.ACTIVE),
    ).toBeInTheDocument();
  });

  it("a customer someone else already blocked shows alreadyBlockedError and refreshes the profile", async () => {
    rejectBlockWith(
      "failed-precondition",
      CHANGE_CUSTOMER_STATUS_ERROR_REASON.INVALID_TRANSITION,
    );
    const profile = renderProfile();
    await profile.openBlockDialog();
    await profile.typeBlockNote(BLOCK_NOTE);
    const detailCallsBefore = vi.mocked(fetchCustomerDetail).mock.calls.length;

    await profile.confirmBlock();

    expect(
      await profile.findText(
        testI18n.t("business:customers.block.alreadyBlockedError"),
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(vi.mocked(fetchCustomerDetail).mock.calls.length).toBeGreaterThan(
        detailCallsBefore,
      );
    });
  });

  it("a caller without permission sees errors.permissionDenied", async () => {
    rejectBlockWith("permission-denied");
    const profile = renderProfile();
    await profile.openBlockDialog();
    await profile.typeBlockNote(BLOCK_NOTE);

    await profile.confirmBlock();

    expect(
      await profile.findErrorMessage(ERROR_MESSAGE_KEY.PERMISSION_DENIED),
    ).toBeInTheDocument();
  });

  it("cancelling the dialog blocks nobody", async () => {
    const profile = renderProfile();
    await profile.openBlockDialog();
    await profile.typeBlockNote(BLOCK_NOTE);

    await profile.cancelBlock();

    expect(profile.queryBlockDialog()).toBeNull();
    expect(changeCustomerStatus).not.toHaveBeenCalled();
  });

  it("a blocked customer is not offered the block action", async () => {
    vi.mocked(fetchCustomerDetail).mockResolvedValue({
      ...ANA,
      status: CUSTOMER_STATUS.BLOCKED,
    });
    const profile = renderProfile();

    expect(
      await profile.findCustomerStatus(CUSTOMER_STATUS.BLOCKED),
    ).toBeInTheDocument();
    expect(profile.queryBlockAction()).toBeNull();
  });
});

describe("CustomerProfilePage unblock a customer (KAN-94)", () => {
  const UNBLOCK_NOTE = "Pagó lo pendiente";
  const BLOCKED_ANA: CustomerDetail = {
    ...ANA,
    status: CUSTOMER_STATUS.BLOCKED,
    statusHistory: [
      {
        changedAt: new Date("2026-11-10T15:00:00.000Z"),
        note: "No se presentó tres veces",
        status: CUSTOMER_STATUS.BLOCKED,
      },
    ],
  };

  const mockBusinessStatus = (status: BusinessStatus): void => {
    vi.mocked(fetchBusinessGate).mockResolvedValue({
      currency: null,
      name: "Salon Central",
      rejectionReason: null,
      signedUpAt: null,
      status,
      timeZone: BUSINESS_TIME_ZONE,
    });
  };

  const rejectUnblockWith = (
    code: FunctionsErrorCodeCore,
    reason?: string,
  ): void => {
    vi.mocked(changeCustomerStatus).mockRejectedValue(
      new FunctionsError(code, code, reason ? { reason } : undefined),
    );
  };

  const fillUnblock = async (
    profile: ReturnType<typeof createCustomerProfileScreen>,
    note: string = UNBLOCK_NOTE,
  ): Promise<void> => {
    await profile.openUnblockDialog();
    await profile.typeUnblockNote(note);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockBusinessStatus(BUSINESS_STATUS.ACTIVE);
    vi.mocked(fetchCustomerDetail).mockResolvedValue(BLOCKED_ANA);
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
    vi.mocked(changeCustomerStatus).mockResolvedValue({
      customerId: ANA.id,
      status: CUSTOMER_STATUS.ACTIVE,
    });
  });

  it("AC-KAN-94-01 / AC-KAN-94-05: unblocks with the note, shows active and adds the change to the history", async () => {
    const profile = renderProfile();
    await fillUnblock(profile);
    const unblockedAt = new Date("2026-11-20T16:30:00.000Z");
    vi.mocked(fetchCustomerDetail).mockResolvedValue({
      ...BLOCKED_ANA,
      status: CUSTOMER_STATUS.ACTIVE,
      statusHistory: [
        ...(BLOCKED_ANA.statusHistory ?? []),
        {
          changedAt: unblockedAt,
          note: UNBLOCK_NOTE,
          status: CUSTOMER_STATUS.ACTIVE,
        },
      ],
    });

    await profile.confirmUnblock();

    expect(changeCustomerStatus).toHaveBeenCalledWith({
      businessId: SUBSCRIBER_SESSION.businessId,
      customerId: ANA.id,
      note: UNBLOCK_NOTE,
      status: CUSTOMER_STATUS.ACTIVE,
    });
    await waitFor(() => {
      expect(profile.queryUnblockDialog()).toBeNull();
    });
    expect(await profile.findBlockAction()).toBeInTheDocument();
    const history = await profile.findStatusHistory();
    await waitFor(() => {
      expect(within(history).getAllByRole(ARIA_ROLE.LIST_ITEM)).toHaveLength(2);
    });
    const [newest, oldest] = within(history).getAllByRole(ARIA_ROLE.LIST_ITEM);
    expect(newest).toHaveTextContent(UNBLOCK_NOTE);
    expect(newest).toHaveTextContent(
      formatDateTime(unblockedAt, BUSINESS_TIME_ZONE, testI18n.language),
    );
    expect(oldest).toHaveTextContent("No se presentó tres veces");
  });

  it("AC-KAN-94-02: an empty note shows validation:required and unblocks nobody", async () => {
    const profile = renderProfile();
    await fillUnblock(profile, "   ");

    await profile.confirmUnblock();

    expect(
      await profile.findText(testI18n.t("validation:required")),
    ).toBeInTheDocument();
    expect(changeCustomerStatus).not.toHaveBeenCalled();
  });

  it.each([BUSINESS_STATUS.INACTIVE, BUSINESS_STATUS.SUSPENDED])(
    "AC-KAN-94-03: a %s business sees the unblock action disabled",
    async (status) => {
      mockBusinessStatus(status);
      const profile = renderProfile();

      await waitFor(async () => {
        expect(await profile.findUnblockAction()).toBeDisabled();
      });
    },
  );

  it("AC-KAN-94-03: a business that became read-only with the dialog open shows business:errors.readOnly", async () => {
    rejectUnblockWith(
      "failed-precondition",
      CHANGE_CUSTOMER_STATUS_ERROR_REASON.BUSINESS_READ_ONLY,
    );
    const profile = renderProfile();
    await fillUnblock(profile);

    await profile.confirmUnblock();

    expect(
      await profile.findText(testI18n.t("business:errors.readOnly")),
    ).toBeInTheDocument();
  });

  it("AC-KAN-94-04: a network failure keeps the dialog open with the note and the customer blocked", async () => {
    rejectUnblockWith("unavailable");
    const profile = renderProfile();
    await fillUnblock(profile);

    await profile.confirmUnblock();

    expect(
      await profile.findText(testI18n.t(`common:${ERROR_MESSAGE_KEY.NETWORK}`)),
    ).toBeInTheDocument();
    expect(profile.queryUnblockDialog()).not.toBeNull();
    expect(
      await profile.findAllText(
        testI18n.t(`common:customerStatus.${CUSTOMER_STATUS.BLOCKED}`),
      ),
    ).not.toHaveLength(0);
  });

  it("a customer someone else already unblocked shows alreadyActiveError", async () => {
    rejectUnblockWith(
      "failed-precondition",
      CHANGE_CUSTOMER_STATUS_ERROR_REASON.INVALID_TRANSITION,
    );
    const profile = renderProfile();
    await fillUnblock(profile);

    await profile.confirmUnblock();

    expect(
      await profile.findText(
        testI18n.t("business:customers.unblock.alreadyActiveError"),
      ),
    ).toBeInTheDocument();
  });

  it("cancelling the dialog unblocks nobody", async () => {
    const profile = renderProfile();
    await fillUnblock(profile);

    await profile.cancelBlock();

    expect(profile.queryUnblockDialog()).toBeNull();
    expect(changeCustomerStatus).not.toHaveBeenCalled();
  });

  it("AC-KAN-94-05: a customer that never changed status shows the empty history", async () => {
    vi.mocked(fetchCustomerDetail).mockResolvedValue(ANA);
    const profile = renderProfile();

    const history = await profile.findStatusHistory();

    expect(history).toHaveTextContent(
      testI18n.t("business:customers.statusHistory.empty"),
    );
  });
});
