// @vitest-environment node
import { callApiFunction } from "./callApiFunction";
import { firebaseAdminFake } from "./firebaseAdminFake";
import type { Nullable } from "../../src/types/Nullable";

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
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  OK: 200,
  UNAUTHORIZED: 401,
} as const);

const MS_PER_DAY = 86_400_000;
const SUPER_ADMIN_TOKEN = "token-super-admin";
const SUBSCRIBER_TOKEN = "token-subscriber";

interface SubscriptionAlertsApiBody {
  readonly currency: string;
  readonly expiringSoonCount: number;
  readonly hasMore: boolean;
  readonly items: readonly {
    readonly alertKind: string;
    readonly businessId: string;
    readonly businessName: string;
    readonly currentPeriodEndsAt: Nullable<string>;
    readonly daysRemaining: Nullable<number>;
    readonly planName: string;
    readonly timeZone: string;
  }[];
  readonly nextOffset: Nullable<number>;
  readonly pastDueCount: number;
  readonly revenueAtRiskInCents: number;
  readonly totalCount: number;
}

describe("getSubscriptionAlerts API handler (KAN-188)", () => {
  beforeEach(() => {
    firebaseAdminFake.reset();
    firebaseAdminFake.signIn(SUPER_ADMIN_TOKEN, {
      role: "super_admin",
      uid: "admin-1",
    });
    firebaseAdminFake.signIn(SUBSCRIBER_TOKEN, {
      businessId: "biz-1",
      role: "subscriber",
      uid: "sub-1",
    });
  });

  it("rejects unauthenticated callers and non-super-admins", async () => {
    const unauthenticatedResult = await callApiFunction(
      "getSubscriptionAlerts",
      {},
    );
    expect(unauthenticatedResult.statusCode).toBe(HTTP_STATUS.UNAUTHORIZED);

    const subscriberResult = await callApiFunction(
      "getSubscriptionAlerts",
      {},
      SUBSCRIBER_TOKEN,
    );
    expect(subscriberResult.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
  });

  it("rejects invalid pagination payloads with 400", async () => {
    const invalidResult = await callApiFunction(
      "getSubscriptionAlerts",
      { pageSize: -5 },
      SUPER_ADMIN_TOKEN,
    );
    expect(invalidResult.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
  });

  it("AC-KAN-188-01, AC-KAN-188-02, AC-KAN-188-04: lists past_due first without date, then cancelling active within 7 days soonest first, and excludes auto-renewing subscriptions", async () => {
    const nowMillis = Date.now();
    firebaseAdminFake.documents.set("plans/plan-pro", {
      name: "Plan Profesional",
      priceInCents: 4900,
    });
    firebaseAdminFake.documents.set("plans/plan-basic", {
      name: "Plan Básico",
      priceInCents: 1900,
    });

    // 1. Auto-renewing ending in 2 days -> EXCLUDED (AC-KAN-188-04)
    firebaseAdminFake.documents.set("businesses/biz-auto", {
      name: "Auto Renew Studio",
      status: "active",
      timeZone: "America/Costa_Rica",
    });
    firebaseAdminFake.documents.set(
      "businesses/biz-auto/subscription/current",
      {
        cancelAtPeriodEnd: false,
        currentPeriodEndsAt: firebaseAdminFake.createTimestamp(
          nowMillis + 2 * MS_PER_DAY,
        ),
        planId: "plan-pro",
        status: "active",
      },
    );

    // 2. Cancelling in 5 days -> INCLUDED after 2-day alert (AC-KAN-188-01)
    firebaseAdminFake.documents.set("businesses/biz-later", {
      name: "Clínica Sur",
      status: "active",
      timeZone: "America/Mexico_City",
    });
    firebaseAdminFake.documents.set(
      "businesses/biz-later/subscription/current",
      {
        cancelAtPeriodEnd: true,
        currentPeriodEndsAt: firebaseAdminFake.createTimestamp(
          nowMillis + 5 * MS_PER_DAY,
        ),
        planId: "plan-basic",
        status: "active",
      },
    );

    // 3. Cancelling in 2 days -> INCLUDED before 5-day alert (AC-KAN-188-01)
    firebaseAdminFake.documents.set("businesses/biz-sooner", {
      name: "Barbería Centro",
      status: "active",
      timeZone: "America/Costa_Rica",
    });
    firebaseAdminFake.documents.set(
      "businesses/biz-sooner/subscription/current",
      {
        cancelAtPeriodEnd: true,
        currentPeriodEndsAt: firebaseAdminFake.createTimestamp(
          nowMillis + 2 * MS_PER_DAY,
        ),
        planId: "plan-pro",
        status: "active",
      },
    );

    // 4. Past due -> LISTED FIRST with null end date (AC-KAN-188-02)
    firebaseAdminFake.documents.set("businesses/biz-past-due", {
      name: "Spa Mora",
      status: "active",
      timeZone: "America/Bogota",
    });
    firebaseAdminFake.documents.set(
      "businesses/biz-past-due/subscription/current",
      {
        cancelAtPeriodEnd: false,
        currentPeriodEndsAt: firebaseAdminFake.createTimestamp(
          nowMillis - MS_PER_DAY,
        ),
        planId: "plan-pro",
        status: "past_due",
      },
    );

    // 5. Cancelling in 15 days -> OUTSIDE 7-day window -> EXCLUDED
    firebaseAdminFake.documents.set("businesses/biz-far", {
      name: "Estudio Lejano",
      status: "active",
      timeZone: "UTC",
    });
    firebaseAdminFake.documents.set("businesses/biz-far/subscription/current", {
      cancelAtPeriodEnd: true,
      currentPeriodEndsAt: firebaseAdminFake.createTimestamp(
        nowMillis + 15 * MS_PER_DAY,
      ),
      planId: "plan-basic",
      status: "active",
    });

    const result = await callApiFunction(
      "getSubscriptionAlerts",
      {},
      SUPER_ADMIN_TOKEN,
    );

    expect(result.statusCode).toBe(HTTP_STATUS.OK);
    const body = result.body as unknown as SubscriptionAlertsApiBody;
    expect(body.totalCount).toBe(3);
    expect(body.pastDueCount).toBe(1);
    expect(body.expiringSoonCount).toBe(2);
    expect(body.revenueAtRiskInCents).toBe(4900 + 4900 + 1900);
    expect(body.items.map((item) => item.businessId)).toEqual([
      "biz-past-due",
      "biz-sooner",
      "biz-later",
    ]);
    expect(body.items[0]?.currentPeriodEndsAt).toBeNull();
    expect(body.items[0]?.daysRemaining).toBeNull();
    expect(body.items[1]?.daysRemaining).toBe(2);
    expect(body.items[1]?.timeZone).toBe("America/Costa_Rica");
  });

  it("AC-KAN-188-06: paginates alerts on the server with offset, pageSize, and totalCount", async () => {
    firebaseAdminFake.documents.set("plans/plan-basic", {
      name: "Plan Básico",
      priceInCents: 1900,
    });

    for (let index = 1; index <= 7; index += 1) {
      firebaseAdminFake.documents.set(`businesses/biz-${index}`, {
        name: `Negocio ${index}`,
        status: "active",
        timeZone: "UTC",
      });
      firebaseAdminFake.documents.set(
        `businesses/biz-${index}/subscription/current`,
        {
          cancelAtPeriodEnd: false,
          planId: "plan-basic",
          status: "past_due",
        },
      );
    }

    const firstPage = await callApiFunction(
      "getSubscriptionAlerts",
      { offset: 0, pageSize: 5 },
      SUPER_ADMIN_TOKEN,
    );
    expect(firstPage.statusCode).toBe(HTTP_STATUS.OK);
    const firstBody = firstPage.body as unknown as SubscriptionAlertsApiBody;
    expect(firstBody.items).toHaveLength(5);
    expect(firstBody.totalCount).toBe(7);
    expect(firstBody.hasMore).toBe(true);
    expect(firstBody.nextOffset).toBe(5);

    const secondPage = await callApiFunction(
      "getSubscriptionAlerts",
      { offset: 5, pageSize: 5 },
      SUPER_ADMIN_TOKEN,
    );
    expect(secondPage.statusCode).toBe(HTTP_STATUS.OK);
    const secondBody = secondPage.body as unknown as SubscriptionAlertsApiBody;
    expect(secondBody.items).toHaveLength(2);
    expect(secondBody.hasMore).toBe(false);
    expect(secondBody.nextOffset).toBeNull();
  });
});
