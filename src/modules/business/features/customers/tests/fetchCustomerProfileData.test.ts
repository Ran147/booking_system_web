import {
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  startAfter,
  where,
} from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BOOKING_STATUS } from "@/domain";
import type { PageCursor } from "@/types";
import { mapCustomerDetail } from "../api/CustomerDocument.schema";
import { fetchCustomerBookingsPage } from "../api/fetchCustomerBookingsPage";
import { fetchCustomerMetrics } from "../api/fetchCustomerMetrics";

const BUSINESS_ID = "business-a";
const CUSTOMER_ID = "customer-ana";
const PAGE_SIZE = 2;
const STARTS_AT = new Date("2026-11-20T15:00:00.000Z");

const buildBookingDocument = (
  id: string,
): { ["data"]: () => Record<string, unknown>; id: string } => ({
  ["data"]: () => ({
    serviceSnapshot: {
      durationMinutes: 30,
      name: "Corte",
      priceInCents: 500000,
    },
    startsAt: { toDate: () => STARTS_AT },
    status: BOOKING_STATUS.COMPLETED,
  }),
  id,
});

vi.mock("firebase/firestore", () => ({
  collection: vi.fn((...segments: unknown[]) => ({ segments })),
  getCountFromServer: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn((count: number) => ({ limit: count })),
  orderBy: vi.fn((field: string, direction?: string) => ({
    direction,
    orderBy: field,
  })),
  query: vi.fn((base: unknown, ...constraints: unknown[]) => ({
    base,
    constraints,
  })),
  startAfter: vi.fn((cursor: unknown) => ({ startAfter: cursor })),
  where: vi.fn((field: string, operator: string, value: unknown) => ({
    field,
    operator,
    value,
  })),
}));

vi.mock("@/services/firebase", () => ({
  firestore: {},
}));

describe("customer profile data (KAN-90)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDocs).mockResolvedValue({
      docs: [buildBookingDocument("b1"), buildBookingDocument("b2")],
    } as never);
  });

  it("AC-KAN-90-06: reads one page of the customer's bookings, newest first, from the cursor", async () => {
    const cursor = { id: "b0" } as unknown as PageCursor;

    const page = await fetchCustomerBookingsPage({
      businessId: BUSINESS_ID,
      customerId: CUSTOMER_ID,
      pageCursor: cursor,
      pageSize: PAGE_SIZE,
    });

    expect(where).toHaveBeenCalledWith("customerId", "==", CUSTOMER_ID);
    expect(orderBy).toHaveBeenCalledWith("startsAt", "desc");
    expect(startAfter).toHaveBeenCalledWith(cursor);
    expect(limit).toHaveBeenCalledWith(PAGE_SIZE);
    expect(page.items).toEqual([
      {
        id: "b1",
        priceInCents: 500000,
        serviceName: "Corte",
        startsAt: STARTS_AT,
        status: BOOKING_STATUS.COMPLETED,
      },
      expect.objectContaining({ id: "b2" }),
    ]);
    expect(page.nextCursor).toEqual(expect.objectContaining({ id: "b2" }));
  });

  it("AC-KAN-90-02: counts every booking, the cancelled and the no-show ones, and takes the last completed visit", async () => {
    vi.mocked(getCountFromServer)
      .mockResolvedValueOnce({ ["data"]: () => ({ count: 12 }) } as never)
      .mockResolvedValueOnce({ ["data"]: () => ({ count: 3 }) } as never)
      .mockResolvedValueOnce({ ["data"]: () => ({ count: 1 }) } as never);

    const metrics = await fetchCustomerMetrics(BUSINESS_ID, CUSTOMER_ID);

    expect(metrics).toEqual({
      cancelledCount: 3,
      lastVisitAt: STARTS_AT,
      noShowCount: 1,
      totalCount: 12,
    });
    expect(where).toHaveBeenCalledWith(
      "status",
      "==",
      BOOKING_STATUS.CANCELLED,
    );
    expect(where).toHaveBeenCalledWith("status", "==", BOOKING_STATUS.NO_SHOW);
    expect(where).toHaveBeenCalledWith(
      "status",
      "==",
      BOOKING_STATUS.COMPLETED,
    );
    expect(limit).toHaveBeenCalledWith(1);
    expect(getDocs).toHaveBeenCalledTimes(1);
  });

  it("AC-KAN-90-05: without completed bookings there is no last visit", async () => {
    vi.mocked(getCountFromServer).mockResolvedValue({
      ["data"]: () => ({ count: 0 }),
    } as never);
    vi.mocked(getDocs).mockResolvedValue({ docs: [] } as never);

    const metrics = await fetchCustomerMetrics(BUSINESS_ID, CUSTOMER_ID);

    expect(metrics).toEqual({
      cancelledCount: 0,
      lastVisitAt: null,
      noShowCount: 0,
      totalCount: 0,
    });
  });
});

describe("mapCustomerDetail status history (KAN-94)", () => {
  const buildCustomerDocument = (
    fields: Record<string, unknown>,
  ): Parameters<typeof mapCustomerDetail>[0] =>
    ({
      ["data"]: () => ({ fullName: "Ana", status: "active", ...fields }),
      id: CUSTOMER_ID,
    }) as unknown as Parameters<typeof mapCustomerDetail>[0];

  it("AC-KAN-94-05: reads each change with its date, note and status", () => {
    const changedAt = new Date("2026-11-10T15:00:00.000Z");

    const customer = mapCustomerDetail(
      buildCustomerDocument({
        status: "blocked",
        statusHistory: [
          {
            changedAt: { toDate: (): Date => changedAt },
            changedBy: "owner-uid",
            note: "No se presentó",
            status: "blocked",
          },
        ],
      }),
    );

    expect(customer.statusHistory).toEqual([
      { changedAt, note: "No se presentó", status: "blocked" },
    ]);
  });

  it("accepts a customer that never changed status", () => {
    expect(mapCustomerDetail(buildCustomerDocument({})).statusHistory).toEqual(
      [],
    );
  });
});
