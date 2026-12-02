// Mirror of src/domain/subscription/SubscriptionStatus.constants.ts — keep in sync.
export const SUBSCRIPTION_STATUS = Object.freeze({
  ACTIVE: "active",
  CANCELLED: "cancelled",
  EXPIRED: "expired",
  PAST_DUE: "past_due",
} as const);
