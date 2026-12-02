import { z } from "zod";
import { SUBSCRIPTION_ALERT_KIND } from "../constants/SubscriptionAlerts.constants";
import type { SubscriptionAlertsPage } from "../models";

const nonNegativeIntSchema = z.number().int().nonnegative();

const subscriptionAlertSchema = z.object({
  alertKind: z.enum([
    SUBSCRIPTION_ALERT_KIND.EXPIRING_SOON,
    SUBSCRIPTION_ALERT_KIND.PAST_DUE,
  ]),
  businessId: z.string().min(1),
  businessName: z.string(),
  currentPeriodEndsAt: z.string().nullable(),
  daysRemaining: z.number().int().nonnegative().nullable(),
  monthlyRevenueAtRiskInCents: nonNegativeIntSchema,
  planId: z.string(),
  planName: z.string(),
  status: z.string(),
  timeZone: z.string().min(1),
});

export const subscriptionAlertsResponseSchema = z.object({
  currency: z.string().min(1),
  expiringSoonCount: nonNegativeIntSchema,
  hasMore: z.boolean(),
  items: z.array(subscriptionAlertSchema),
  nextOffset: nonNegativeIntSchema.nullable(),
  pastDueCount: nonNegativeIntSchema,
  revenueAtRiskInCents: nonNegativeIntSchema,
  totalCount: nonNegativeIntSchema,
});

export const parseSubscriptionAlertsResponse = (
  rawResponse: unknown,
): SubscriptionAlertsPage =>
  subscriptionAlertsResponseSchema.parse(rawResponse);
