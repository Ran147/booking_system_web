// @vitest-environment node
import { callApiFunction } from "./callApiFunction";
import { firebaseAdminFake } from "./firebaseAdminFake";

vi.mock("firebase-admin/app", () => ({
  cert: vi.fn(),
  getApps: (): object[] => [{}],
  initializeApp: vi.fn(),
}));

vi.mock("firebase-admin/auth", async () => {
  const { firebaseAdminFake: fake } = await import("./firebaseAdminFake");
  return { getAuth: (): typeof fake.auth => fake.auth };
});

vi.mock("firebase-admin/firestore", async () => {
  const { firebaseAdminFake: fake } = await import("./firebaseAdminFake");
  return {
    getFirestore: (): typeof fake.firestore => fake.firestore,
    Timestamp: {
      fromDate: (date: Date): ReturnType<typeof fake.createTimestamp> =>
        fake.createTimestamp(date.getTime()),
      fromMillis: fake.createTimestamp,
      now: (): ReturnType<typeof fake.createTimestamp> =>
        fake.createTimestamp(Date.now()),
    },
  };
});

const HTTP_STATUS = Object.freeze({
  FORBIDDEN: 403,
  OK: 200,
  UNAUTHORIZED: 401,
} as const);

const SUPER_ADMIN_TOKEN = "token-super-admin";
const SUBSCRIBER_TOKEN = "token-subscriber";
const CUSTOMER_TOKEN = "token-customer";

interface PlatformMetricsApiBody {
  readonly activeBusinessesCount: number;
  readonly bookingStatusBreakdown: {
    readonly cancelled: number;
    readonly completed: number;
    readonly confirmed: number;
    readonly noShow: number;
    readonly pending: number;
  };
  readonly businessStatusBreakdown: {
    readonly active: number;
    readonly inactive: number;
    readonly pending: number;
    readonly rejected: number;
    readonly suspended: number;
    readonly total: number;
  };
  readonly currency: string;
  readonly planPerformance: readonly {
    readonly activeBusinessesCount: number;
    readonly planId: string;
    readonly revenueInCents: number;
  }[];
  readonly topBusinesses: readonly {
    readonly businessId: string;
    readonly revenueInCents: number;
  }[];
  readonly totalBookingsCount: number;
  readonly totalRevenueInCents: number;
}

describe("getPlatformMetrics API handler (KAN-187)", () => {
  beforeEach(() => {
    firebaseAdminFake.reset();
    firebaseAdminFake.signIn(SUPER_ADMIN_TOKEN, {
      role: "super_admin",
      uid: "admin-1",
    });
    firebaseAdminFake.signIn(SUBSCRIBER_TOKEN, {
      businessId: "biz-active",
      role: "subscriber",
      uid: "sub-1",
    });
    firebaseAdminFake.signIn(CUSTOMER_TOKEN, {
      role: "customer",
      uid: "cust-1",
    });
  });

  it("AC-KAN-187-07: rejects unauthenticated callers with 401 and non-super-admins with 403 without leaking numbers", async () => {
    const unauthenticatedResult = await callApiFunction(
      "getPlatformMetrics",
      {},
    );
    expect(unauthenticatedResult.statusCode).toBe(HTTP_STATUS.UNAUTHORIZED);
    expect(unauthenticatedResult.body).not.toHaveProperty(
      "activeBusinessesCount",
    );

    const subscriberResult = await callApiFunction(
      "getPlatformMetrics",
      {},
      SUBSCRIBER_TOKEN,
    );
    expect(subscriberResult.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
    expect(subscriberResult.body).not.toHaveProperty("totalRevenueInCents");

    const customerResult = await callApiFunction(
      "getPlatformMetrics",
      {},
      CUSTOMER_TOKEN,
    );
    expect(customerResult.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
    expect(customerResult.body).not.toHaveProperty("totalBookingsCount");
  });

  it("AC-KAN-187-03: returns zero metrics when platform has no businesses, payments, or bookings", async () => {
    const result = await callApiFunction(
      "getPlatformMetrics",
      {},
      SUPER_ADMIN_TOKEN,
    );

    expect(result.statusCode).toBe(HTTP_STATUS.OK);
    const body = result.body as unknown as PlatformMetricsApiBody;
    expect(body.activeBusinessesCount).toBe(0);
    expect(body.totalRevenueInCents).toBe(0);
    expect(body.totalBookingsCount).toBe(0);
    expect(body.currency).toBe("USD");
  });

  it("AC-KAN-187-01, AC-KAN-187-04, AC-KAN-187-08: counts only active businesses, includes inactive/suspended/pending payments & all bookings, excludes failed & refunded payments", async () => {
    const nowTimestamp = firebaseAdminFake.createTimestamp(Date.now());

    firebaseAdminFake.documents.set("plans/plan-pro", {
      name: "Plan Profesional",
      priceInCents: 4900,
    });
    firebaseAdminFake.documents.set("plans/plan-basic", {
      name: "Plan Básico",
      priceInCents: 1900,
    });

    // 1. Active business: counts as active, succeeded payment counts, failed payment excluded
    firebaseAdminFake.documents.set("businesses/biz-active", {
      createdAt: nowTimestamp,
      name: "Barbería Centro",
      status: "active",
    });
    firebaseAdminFake.documents.set(
      "businesses/biz-active/subscription/current",
      { planId: "plan-pro", status: "active" },
    );
    firebaseAdminFake.documents.set("businesses/biz-active/payments/pay-1", {
      amountInCents: 4900,
      createdAt: nowTimestamp,
      planId: "plan-pro",
      refundedAt: null,
      result: "succeeded",
    });
    firebaseAdminFake.documents.set("businesses/biz-active/payments/pay-fail", {
      amountInCents: 4900,
      createdAt: nowTimestamp,
      planId: "plan-pro",
      refundedAt: null,
      result: "failed",
    });
    firebaseAdminFake.documents.set("businesses/biz-active/bookings/bk-1", {
      startsAt: nowTimestamp,
      status: "completed",
    });
    firebaseAdminFake.documents.set("businesses/biz-active/bookings/bk-2", {
      startsAt: nowTimestamp,
      status: "cancelled",
    });

    // 2. Suspended business: NOT active, but past succeeded payment & bookings count (AC-KAN-187-04)
    firebaseAdminFake.documents.set("businesses/biz-suspended", {
      createdAt: nowTimestamp,
      name: "Estudio Pausa",
      status: "suspended",
    });
    firebaseAdminFake.documents.set(
      "businesses/biz-suspended/subscription/current",
      { planId: "plan-basic", status: "past_due" },
    );
    firebaseAdminFake.documents.set(
      "businesses/biz-suspended/payments/pay-sus",
      {
        amountInCents: 1900,
        createdAt: nowTimestamp,
        planId: "plan-basic",
        refundedAt: null,
        result: "succeeded",
      },
    );
    firebaseAdminFake.documents.set("businesses/biz-suspended/bookings/bk-3", {
      startsAt: nowTimestamp,
      status: "no_show",
    });

    // 3. Pending business: NOT active, checkout payment DOES count (AC-KAN-187-08, AS-9)
    firebaseAdminFake.documents.set("businesses/biz-pending", {
      createdAt: nowTimestamp,
      name: "Spa Nuevo",
      status: "pending",
    });
    firebaseAdminFake.documents.set(
      "businesses/biz-pending/payments/pay-pend",
      {
        amountInCents: 1900,
        createdAt: nowTimestamp,
        planId: "plan-basic",
        refundedAt: null,
        result: "succeeded",
      },
    );

    // 4. Rejected business: NOT active, refunded payment DOES NOT count (AC-KAN-187-08, AS-9)
    firebaseAdminFake.documents.set("businesses/biz-rejected", {
      createdAt: nowTimestamp,
      name: "Negocio Rechazado",
      status: "rejected",
    });
    firebaseAdminFake.documents.set(
      "businesses/biz-rejected/payments/pay-ref",
      {
        amountInCents: 4900,
        createdAt: nowTimestamp,
        planId: "plan-pro",
        refundedAt: nowTimestamp,
        result: "succeeded",
      },
    );

    const result = await callApiFunction(
      "getPlatformMetrics",
      {},
      SUPER_ADMIN_TOKEN,
    );

    expect(result.statusCode).toBe(HTTP_STATUS.OK);
    const body = result.body as unknown as PlatformMetricsApiBody;
    expect(body.activeBusinessesCount).toBe(1);
    expect(body.totalRevenueInCents).toBe(4900 + 1900 + 1900);
    expect(body.totalBookingsCount).toBe(3);
    expect(body.businessStatusBreakdown).toEqual({
      active: 1,
      inactive: 0,
      pending: 1,
      rejected: 1,
      suspended: 1,
      total: 4,
    });
    expect(body.bookingStatusBreakdown).toEqual({
      cancelled: 1,
      completed: 1,
      confirmed: 0,
      noShow: 1,
      pending: 0,
    });
    expect(body.topBusinesses[0]?.businessId).toBe("biz-active");
  });
});
