export const SUBSCRIPTION_ALERT_KIND = Object.freeze({
  EXPIRING_SOON: "expiring_soon",
  PAST_DUE: "past_due",
} as const);

export type SubscriptionAlertKind =
  (typeof SUBSCRIPTION_ALERT_KIND)[keyof typeof SUBSCRIPTION_ALERT_KIND];

export const SUBSCRIPTION_ALERT_FILTER = Object.freeze({
  ALL: "all",
  EXPIRING_SOON: "expiring_soon",
  PAST_DUE: "past_due",
} as const);

export type SubscriptionAlertFilter =
  (typeof SUBSCRIPTION_ALERT_FILTER)[keyof typeof SUBSCRIPTION_ALERT_FILTER];

export const SUBSCRIPTION_ALERT_CONFIG = Object.freeze({
  DEFAULT_WINDOW_DAYS: 7,
  PREVIEW_PAGE_SIZE: 5,
} as const);
