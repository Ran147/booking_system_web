import { z } from "zod";
import { SUBSCRIPTION_ALERTS } from "../constants/SubscriptionAlerts.constants.js";

export const getSubscriptionAlertsPayloadSchema = z
  .object({
    offset: z
      .number()
      .int()
      .nonnegative()
      .default(SUBSCRIPTION_ALERTS.DEFAULT_OFFSET),
    pageSize: z
      .number()
      .int()
      .positive()
      .max(SUBSCRIPTION_ALERTS.MAX_PAGE_SIZE)
      .default(SUBSCRIPTION_ALERTS.DEFAULT_PAGE_SIZE),
    urgencyFilter: z
      .enum([
        SUBSCRIPTION_ALERTS.FILTER_ALL,
        SUBSCRIPTION_ALERTS.ALERT_KIND_PAST_DUE,
        SUBSCRIPTION_ALERTS.ALERT_KIND_EXPIRING_SOON,
      ])
      .default(SUBSCRIPTION_ALERTS.FILTER_ALL),
    windowDays: z
      .number()
      .int()
      .positive()
      .max(SUBSCRIPTION_ALERTS.MAX_WINDOW_DAYS)
      .default(SUBSCRIPTION_ALERTS.DEFAULT_WINDOW_DAYS),
  })
  .default({
    offset: SUBSCRIPTION_ALERTS.DEFAULT_OFFSET,
    pageSize: SUBSCRIPTION_ALERTS.DEFAULT_PAGE_SIZE,
    urgencyFilter: SUBSCRIPTION_ALERTS.FILTER_ALL,
    windowDays: SUBSCRIPTION_ALERTS.DEFAULT_WINDOW_DAYS,
  });

export type ParsedGetSubscriptionAlertsPayload = z.infer<
  typeof getSubscriptionAlertsPayloadSchema
>;
