export const SUBSCRIPTION_ALERTS = Object.freeze({
  ALERT_KIND_EXPIRING_SOON: "expiring_soon",
  ALERT_KIND_PAST_DUE: "past_due",
  DEFAULT_CURRENCY: "USD",
  DEFAULT_OFFSET: 0,
  DEFAULT_PAGE_SIZE: 5,
  DEFAULT_PLAN_NAME: "Plan",
  DEFAULT_TIME_ZONE: "UTC",
  DEFAULT_WINDOW_DAYS: 7,
  FILTER_ALL: "all",
  MAX_PAGE_SIZE: 50,
  MAX_WINDOW_DAYS: 90,
  MS_PER_DAY: 86_400_000,
  SUBSCRIPTION_DOCUMENT_ID: "current",
} as const);

export const SUBSCRIPTION_ALERTS_ERROR = Object.freeze({
  INVALID_PAYLOAD:
    "Invalid pagination or window parameters for subscription alerts",
} as const);
