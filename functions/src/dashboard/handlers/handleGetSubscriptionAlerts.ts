import { CallableFailure } from "../../shared/CallableFailure.js";
import { assertSuperAdminCaller } from "../../shared/assertSuperAdminCaller.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { SUBSCRIPTION_STATUS } from "../../shared/constants/SubscriptionStatus.constants.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import type { Nullable } from "../../shared/types/Nullable.js";
import {
  SUBSCRIPTION_ALERTS,
  SUBSCRIPTION_ALERTS_ERROR,
} from "../constants/SubscriptionAlerts.constants.js";
import type {
  GetSubscriptionAlertsResponse,
  SubscriptionAlertItem,
} from "../models/GetSubscriptionAlerts.query.js";
import { getSubscriptionAlertsPayloadSchema } from "../models/GetSubscriptionAlerts.schema.js";

interface PlanCatalogEntry {
  readonly name: string;
  readonly priceInCents: number;
}

const MILLISECONDS_PER_SECOND = 1000;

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

const compareSubscriptionAlerts = (
  firstAlert: SubscriptionAlertItem,
  secondAlert: SubscriptionAlertItem,
): number => {
  const firstIsPastDue =
    firstAlert.alertKind === SUBSCRIPTION_ALERTS.ALERT_KIND_PAST_DUE;
  const secondIsPastDue =
    secondAlert.alertKind === SUBSCRIPTION_ALERTS.ALERT_KIND_PAST_DUE;

  if (firstIsPastDue !== secondIsPastDue) {
    return firstIsPastDue ? -1 : 1;
  }

  if (
    !firstIsPastDue &&
    firstAlert.currentPeriodEndsAt &&
    secondAlert.currentPeriodEndsAt
  ) {
    const endsAtDifference =
      new Date(firstAlert.currentPeriodEndsAt).getTime() -
      new Date(secondAlert.currentPeriodEndsAt).getTime();
    if (endsAtDifference !== 0) {
      return endsAtDifference;
    }
  }

  return firstAlert.businessName.localeCompare(secondAlert.businessName);
};

export const handleGetSubscriptionAlerts = async ({
  caller,
  firestore,
  now,
  payload,
}: CallableHandlerInput): Promise<GetSubscriptionAlertsResponse> => {
  assertSuperAdminCaller(caller);

  const parsedPayload = getSubscriptionAlertsPayloadSchema.safeParse(
    payload ?? {},
  );
  if (!parsedPayload.success) {
    throw new CallableFailure(
      "invalid-argument",
      SUBSCRIPTION_ALERTS_ERROR.INVALID_PAYLOAD,
    );
  }

  const { offset, pageSize, urgencyFilter, windowDays } = parsedPayload.data;

  const [plansSnapshot, businessesSnapshot] = await Promise.all([
    firestore.collection(FIRESTORE_COLLECTION.PLANS).get(),
    firestore.collection(FIRESTORE_COLLECTION.BUSINESSES).get(),
  ]);

  const planById = new Map<string, PlanCatalogEntry>();
  for (const planDocument of plansSnapshot.docs) {
    const planData = planDocument.data();
    planById.set(planDocument.id, {
      name:
        typeof planData.name === "string" && planData.name.trim().length > 0
          ? planData.name.trim()
          : SUBSCRIPTION_ALERTS.DEFAULT_PLAN_NAME,
      priceInCents: readNonNegativeInteger(planData.priceInCents),
    });
  }

  const businessSubscriptions = await Promise.all(
    businessesSnapshot.docs.map(async (businessDocument) => {
      const subscriptionSnapshot = await businessDocument.ref
        .collection(FIRESTORE_COLLECTION.SUBSCRIPTION)
        .doc(SUBSCRIPTION_ALERTS.SUBSCRIPTION_DOCUMENT_ID)
        .get();
      return { businessDocument, subscriptionSnapshot };
    }),
  );

  const nowMillis = now.getTime();
  const windowLimitMillis =
    nowMillis + windowDays * SUBSCRIPTION_ALERTS.MS_PER_DAY;

  const allAlerts: SubscriptionAlertItem[] = [];
  let pastDueCount = 0;
  let expiringSoonCount = 0;
  let revenueAtRiskInCents = 0;

  for (const {
    businessDocument,
    subscriptionSnapshot,
  } of businessSubscriptions) {
    if (!subscriptionSnapshot.exists) {
      continue;
    }

    const subscriptionData = subscriptionSnapshot.data();
    if (!subscriptionData) {
      continue;
    }

    const businessData = businessDocument.data();
    const businessName =
      typeof businessData.name === "string" &&
      businessData.name.trim().length > 0
        ? businessData.name.trim()
        : businessDocument.id;
    const timeZone =
      typeof businessData.timeZone === "string" &&
      businessData.timeZone.trim().length > 0
        ? businessData.timeZone.trim()
        : SUBSCRIPTION_ALERTS.DEFAULT_TIME_ZONE;
    const planId =
      typeof subscriptionData.planId === "string"
        ? subscriptionData.planId
        : "";
    const planEntry = planById.get(planId);
    const planName = planEntry?.name ?? SUBSCRIPTION_ALERTS.DEFAULT_PLAN_NAME;
    const monthlyRevenueAtRiskInCents = planEntry?.priceInCents ?? 0;

    if (subscriptionData.status === SUBSCRIPTION_STATUS.PAST_DUE) {
      pastDueCount += 1;
      revenueAtRiskInCents += monthlyRevenueAtRiskInCents;
      allAlerts.push({
        alertKind: SUBSCRIPTION_ALERTS.ALERT_KIND_PAST_DUE,
        businessId: businessDocument.id,
        businessName,
        currentPeriodEndsAt: null,
        daysRemaining: null,
        monthlyRevenueAtRiskInCents,
        planId,
        planName,
        status: SUBSCRIPTION_STATUS.PAST_DUE,
        timeZone,
      });
      continue;
    }

    const isCancellingActiveSubscription =
      subscriptionData.status === SUBSCRIPTION_STATUS.ACTIVE &&
      subscriptionData.cancelAtPeriodEnd === true;

    if (!isCancellingActiveSubscription) {
      continue;
    }

    const currentPeriodEndsAt = readTimestampDate(
      subscriptionData.currentPeriodEndsAt,
    );
    if (!currentPeriodEndsAt) {
      continue;
    }

    const endsAtMillis = currentPeriodEndsAt.getTime();
    if (endsAtMillis < nowMillis || endsAtMillis > windowLimitMillis) {
      continue;
    }

    const daysRemaining = Math.max(
      0,
      Math.ceil((endsAtMillis - nowMillis) / SUBSCRIPTION_ALERTS.MS_PER_DAY),
    );
    expiringSoonCount += 1;
    revenueAtRiskInCents += monthlyRevenueAtRiskInCents;

    allAlerts.push({
      alertKind: SUBSCRIPTION_ALERTS.ALERT_KIND_EXPIRING_SOON,
      businessId: businessDocument.id,
      businessName,
      currentPeriodEndsAt: currentPeriodEndsAt.toISOString(),
      daysRemaining,
      monthlyRevenueAtRiskInCents,
      planId,
      planName,
      status: SUBSCRIPTION_STATUS.ACTIVE,
      timeZone,
    });
  }

  const filteredAlerts =
    urgencyFilter === SUBSCRIPTION_ALERTS.FILTER_ALL
      ? allAlerts
      : allAlerts.filter((alert) => alert.alertKind === urgencyFilter);

  filteredAlerts.sort(compareSubscriptionAlerts);

  const pageItems = filteredAlerts.slice(offset, offset + pageSize);
  const nextOffsetCandidate = offset + pageItems.length;
  const hasMore = nextOffsetCandidate < filteredAlerts.length;

  return {
    currency: SUBSCRIPTION_ALERTS.DEFAULT_CURRENCY,
    expiringSoonCount,
    hasMore,
    items: pageItems,
    nextOffset: hasMore ? nextOffsetCandidate : null,
    pastDueCount,
    revenueAtRiskInCents,
    totalCount: filteredAlerts.length,
  };
};
