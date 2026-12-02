import { assertSuperAdminCaller } from "../../shared/assertSuperAdminCaller.js";
import { BOOKING_STATUS } from "../../shared/constants/BookingStatus.constants.js";
import { BUSINESS_STATUS } from "../../shared/constants/BusinessStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import type { Nullable } from "../../shared/types/Nullable.js";
import { PLATFORM_METRICS } from "../constants/PlatformMetrics.constants.js";
import type {
  BookingStatusBreakdown,
  BusinessStatusBreakdown,
  GetPlatformMetricsResponse,
  MonthlyTrendPoint,
  PlanPerformanceMetric,
  TopBusinessMetric,
} from "../models/GetPlatformMetrics.query.js";

interface MutableMonthlyBucket {
  bookingsCount: number;
  readonly monthKey: string;
  newBusinessesCount: number;
  revenueInCents: number;
}

interface MutablePlanAccumulator {
  activeBusinessesCount: number;
  bookingsCount: number;
  readonly planId: string;
  readonly planName: string;
  revenueInCents: number;
  totalBusinessesCount: number;
}

interface MutableBookingStatusCounts {
  cancelled: number;
  completed: number;
  confirmed: number;
  noShow: number;
  pending: number;
}

interface MutableBusinessStatusCounts {
  active: number;
  inactive: number;
  pending: number;
  rejected: number;
  suspended: number;
  total: number;
}

const MONTH_PAD_LENGTH = 2;
const MONTH_PAD_CHARACTER = "0";
const MILLISECONDS_PER_SECOND = 1000;

const formatUtcMonthKey = (date: Date): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(
    MONTH_PAD_LENGTH,
    MONTH_PAD_CHARACTER,
  );
  return `${year}-${month}`;
};

const buildRecentMonthBuckets = (
  referenceDate: Date,
): Map<string, MutableMonthlyBucket> => {
  const bucketMap = new Map<string, MutableMonthlyBucket>();
  const baseYear = referenceDate.getUTCFullYear();
  const baseMonth = referenceDate.getUTCMonth();

  for (
    let offset = PLATFORM_METRICS.MONTHLY_SERIES_LENGTH - 1;
    offset >= 0;
    offset -= 1
  ) {
    const monthDate = new Date(Date.UTC(baseYear, baseMonth - offset, 1));
    const monthKey = formatUtcMonthKey(monthDate);
    bucketMap.set(monthKey, {
      bookingsCount: 0,
      monthKey,
      newBusinessesCount: 0,
      revenueInCents: 0,
    });
  }

  return bucketMap;
};

const readTimestampDate = (rawValue: unknown): Nullable<Date> => {
  if (!rawValue) {
    return null;
  }
  if (rawValue instanceof Date) {
    return Number.isNaN(rawValue.getTime()) ? null : rawValue;
  }
  if (
    typeof rawValue === "object" &&
    "toDate" in rawValue &&
    typeof rawValue.toDate === "function"
  ) {
    const parsedDate = rawValue.toDate() as Date;
    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
  }
  if (
    typeof rawValue === "object" &&
    "seconds" in rawValue &&
    typeof rawValue.seconds === "number"
  ) {
    return new Date(rawValue.seconds * MILLISECONDS_PER_SECOND);
  }
  if (
    typeof rawValue === "object" &&
    "milliseconds" in rawValue &&
    typeof rawValue.milliseconds === "number"
  ) {
    return new Date(rawValue.milliseconds);
  }
  if (typeof rawValue === "string") {
    const parsedDate = new Date(rawValue);
    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
  }
  return null;
};

const readNonNegativeInteger = (rawValue: unknown): number => {
  if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
    return 0;
  }
  return Math.max(0, Math.round(rawValue));
};

const isSucceededUnrefundedPayment = (
  paymentData: Record<string, unknown>,
): boolean => {
  const isSucceeded =
    paymentData.result === PLATFORM_METRICS.PAYMENT_SUCCEEDED_VALUE ||
    paymentData.status === PLATFORM_METRICS.PAYMENT_SUCCEEDED_VALUE;
  const hasRefund =
    paymentData.refundedAt !== null && paymentData.refundedAt !== undefined;

  return isSucceeded && !hasRefund;
};

const recordBusinessStatus = (
  counts: MutableBusinessStatusCounts,
  rawStatus: unknown,
): void => {
  counts.total += 1;

  switch (rawStatus) {
    case BUSINESS_STATUS.ACTIVE:
      counts.active += 1;
      break;
    case BUSINESS_STATUS.INACTIVE:
      counts.inactive += 1;
      break;
    case BUSINESS_STATUS.PENDING:
      counts.pending += 1;
      break;
    case BUSINESS_STATUS.REJECTED:
      counts.rejected += 1;
      break;
    case BUSINESS_STATUS.SUSPENDED:
      counts.suspended += 1;
      break;
    default:
      break;
  }
};

const recordBookingStatus = (
  counts: MutableBookingStatusCounts,
  rawStatus: unknown,
): void => {
  switch (rawStatus) {
    case BOOKING_STATUS.CANCELLED:
      counts.cancelled += 1;
      break;
    case BOOKING_STATUS.COMPLETED:
      counts.completed += 1;
      break;
    case BOOKING_STATUS.CONFIRMED:
      counts.confirmed += 1;
      break;
    case BOOKING_STATUS.NO_SHOW:
      counts.noShow += 1;
      break;
    case BOOKING_STATUS.PENDING:
      counts.pending += 1;
      break;
    default:
      break;
  }
};

const getOrCreatePlanAccumulator = (
  planAccumulators: Map<string, MutablePlanAccumulator>,
  planId: string,
  planNameById: ReadonlyMap<string, string>,
): MutablePlanAccumulator => {
  const existing = planAccumulators.get(planId);
  if (existing) {
    return existing;
  }

  const created: MutablePlanAccumulator = {
    activeBusinessesCount: 0,
    bookingsCount: 0,
    planId,
    planName: planNameById.get(planId) ?? PLATFORM_METRICS.DEFAULT_PLAN_NAME,
    revenueInCents: 0,
    totalBusinessesCount: 0,
  };
  planAccumulators.set(planId, created);
  return created;
};

export const handleGetPlatformMetrics = async ({
  caller,
  firestore,
  now,
}: CallableHandlerInput): Promise<GetPlatformMetricsResponse> => {
  assertSuperAdminCaller(caller);

  const [plansSnapshot, businessesSnapshot] = await Promise.all([
    firestore.collection(FIRESTORE_COLLECTION.PLANS).get(),
    firestore.collection(FIRESTORE_COLLECTION.BUSINESSES).get(),
  ]);

  const planNameById = new Map<string, string>();
  const planAccumulators = new Map<string, MutablePlanAccumulator>();

  for (const planDocument of plansSnapshot.docs) {
    const planData = planDocument.data();
    const planName =
      typeof planData.name === "string" && planData.name.trim().length > 0
        ? planData.name.trim()
        : PLATFORM_METRICS.DEFAULT_PLAN_NAME;
    planNameById.set(planDocument.id, planName);
    planAccumulators.set(planDocument.id, {
      activeBusinessesCount: 0,
      bookingsCount: 0,
      planId: planDocument.id,
      planName,
      revenueInCents: 0,
      totalBusinessesCount: 0,
    });
  }

  const businessStatusBreakdown: MutableBusinessStatusCounts = {
    active: 0,
    inactive: 0,
    pending: 0,
    rejected: 0,
    suspended: 0,
    total: 0,
  };
  const bookingStatusBreakdown: MutableBookingStatusCounts = {
    cancelled: 0,
    completed: 0,
    confirmed: 0,
    noShow: 0,
    pending: 0,
  };
  const monthlyBuckets = buildRecentMonthBuckets(now);

  let totalRevenueInCents = 0;
  let totalBookingsCount = 0;
  const businessMetricsList: TopBusinessMetric[] = [];

  const businessSubcollections = await Promise.all(
    businessesSnapshot.docs.map(async (businessDocument) => {
      const businessReference = businessDocument.ref;
      const [paymentsSnapshot, bookingsSnapshot, subscriptionSnapshot] =
        await Promise.all([
          businessReference.collection(FIRESTORE_COLLECTION.PAYMENTS).get(),
          businessReference.collection(FIRESTORE_COLLECTION.BOOKINGS).get(),
          businessReference
            .collection(FIRESTORE_COLLECTION.SUBSCRIPTION)
            .doc(PLATFORM_METRICS.SUBSCRIPTION_DOCUMENT_ID)
            .get(),
        ]);

      return {
        bookingsSnapshot,
        businessDocument,
        paymentsSnapshot,
        subscriptionSnapshot,
      };
    }),
  );

  for (const {
    bookingsSnapshot,
    businessDocument,
    paymentsSnapshot,
    subscriptionSnapshot,
  } of businessSubcollections) {
    const businessData = businessDocument.data();
    const rawStatus =
      typeof businessData.status === "string" ? businessData.status : "";
    const businessName =
      typeof businessData.name === "string" &&
      businessData.name.trim().length > 0
        ? businessData.name.trim()
        : businessDocument.id;

    recordBusinessStatus(businessStatusBreakdown, rawStatus);

    const createdAtDate = readTimestampDate(
      businessData.createdAt ?? businessData.signedUpAt,
    );
    if (createdAtDate) {
      const createdBucket = monthlyBuckets.get(
        formatUtcMonthKey(createdAtDate),
      );
      if (createdBucket) {
        createdBucket.newBusinessesCount += 1;
      }
    }

    const subscriptionData = subscriptionSnapshot.exists
      ? subscriptionSnapshot.data()
      : undefined;
    const subscriptionPlanId =
      typeof subscriptionData?.planId === "string" &&
      subscriptionData.planId.trim().length > 0
        ? subscriptionData.planId.trim()
        : null;

    let businessRevenueInCents = 0;
    let fallbackPaymentPlanId: Nullable<string> = null;

    for (const paymentDocument of paymentsSnapshot.docs) {
      const paymentData = paymentDocument.data();
      if (!isSucceededUnrefundedPayment(paymentData)) {
        continue;
      }

      const amountInCents = readNonNegativeInteger(paymentData.amountInCents);
      businessRevenueInCents += amountInCents;
      totalRevenueInCents += amountInCents;

      const paymentPlanId =
        typeof paymentData.planId === "string" &&
        paymentData.planId.trim().length > 0
          ? paymentData.planId.trim()
          : subscriptionPlanId;

      if (paymentPlanId) {
        fallbackPaymentPlanId = paymentPlanId;
        const planAccumulator = getOrCreatePlanAccumulator(
          planAccumulators,
          paymentPlanId,
          planNameById,
        );
        planAccumulator.revenueInCents += amountInCents;
      }

      const paymentDate = readTimestampDate(
        paymentData.paidAt ?? paymentData.createdAt,
      );
      if (paymentDate) {
        const paymentBucket = monthlyBuckets.get(
          formatUtcMonthKey(paymentDate),
        );
        if (paymentBucket) {
          paymentBucket.revenueInCents += amountInCents;
        }
      }
    }

    const businessBookingsCount = bookingsSnapshot.docs.length;
    totalBookingsCount += businessBookingsCount;

    for (const bookingDocument of bookingsSnapshot.docs) {
      const bookingData = bookingDocument.data();
      recordBookingStatus(bookingStatusBreakdown, bookingData.status);

      const bookingDate = readTimestampDate(
        bookingData.startsAt ?? bookingData.createdAt,
      );
      if (bookingDate) {
        const bookingBucket = monthlyBuckets.get(
          formatUtcMonthKey(bookingDate),
        );
        if (bookingBucket) {
          bookingBucket.bookingsCount += 1;
        }
      }
    }

    const effectivePlanId = subscriptionPlanId ?? fallbackPaymentPlanId;
    if (effectivePlanId) {
      const planAccumulator = getOrCreatePlanAccumulator(
        planAccumulators,
        effectivePlanId,
        planNameById,
      );
      planAccumulator.totalBusinessesCount += 1;
      planAccumulator.bookingsCount += businessBookingsCount;
      if (rawStatus === BUSINESS_STATUS.ACTIVE) {
        planAccumulator.activeBusinessesCount += 1;
      }
    }

    businessMetricsList.push({
      bookingsCount: businessBookingsCount,
      businessId: businessDocument.id,
      businessName,
      planId: effectivePlanId,
      planName: effectivePlanId
        ? (planNameById.get(effectivePlanId) ??
          PLATFORM_METRICS.DEFAULT_PLAN_NAME)
        : PLATFORM_METRICS.DEFAULT_PLAN_NAME,
      revenueInCents: businessRevenueInCents,
      status: rawStatus,
    });
  }

  const planPerformance: PlanPerformanceMetric[] = Array.from(
    planAccumulators.values(),
  )
    .filter(
      (planMetric) =>
        planMetric.totalBusinessesCount > 0 ||
        planMetric.revenueInCents > 0 ||
        planMetric.bookingsCount > 0 ||
        planNameById.has(planMetric.planId),
    )
    .sort(
      (firstPlan, secondPlan) =>
        secondPlan.revenueInCents - firstPlan.revenueInCents ||
        secondPlan.activeBusinessesCount - firstPlan.activeBusinessesCount ||
        firstPlan.planName.localeCompare(secondPlan.planName),
    );

  const topBusinesses: TopBusinessMetric[] = businessMetricsList
    .sort(
      (firstBusiness, secondBusiness) =>
        secondBusiness.revenueInCents - firstBusiness.revenueInCents ||
        secondBusiness.bookingsCount - firstBusiness.bookingsCount ||
        firstBusiness.businessName.localeCompare(secondBusiness.businessName),
    )
    .slice(0, PLATFORM_METRICS.TOP_BUSINESSES_LIMIT);

  const monthlySeries: MonthlyTrendPoint[] = Array.from(
    monthlyBuckets.values(),
  );

  const finalizedBusinessBreakdown: BusinessStatusBreakdown = {
    ...businessStatusBreakdown,
  };
  const finalizedBookingBreakdown: BookingStatusBreakdown = {
    ...bookingStatusBreakdown,
  };

  return {
    activeBusinessesCount: finalizedBusinessBreakdown.active,
    bookingStatusBreakdown: finalizedBookingBreakdown,
    businessStatusBreakdown: finalizedBusinessBreakdown,
    computedAt: now.toISOString(),
    currency: PLATFORM_METRICS.DEFAULT_CURRENCY,
    monthlySeries,
    planPerformance,
    topBusinesses,
    totalBookingsCount,
    totalRevenueInCents,
  };
};
