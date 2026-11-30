// The invitation a business sends a customer to create their account
// (KAN-97, spec 2026-11-30-US-KAN-97 §3.1). Shared by inviteCustomer and the
// sign-up through the invitation.
export const CUSTOMER_INVITATION = Object.freeze({
  // AS-11: the link works for 7 days.
  EXPIRY_MS: 604_800_000,
  // The customer sign-up under the business slug: /<businessSlug>/sign-up
  // (Q4). Mirror of ROUTE_PATH.CUSTOMER.SIGN_UP and
  // CUSTOMER_SIGN_UP_SEARCH_PARAM.INVITATION in src — keep in sync.
  LINK: Object.freeze({
    PATH_SEGMENT: "sign-up",
    TOKEN_PARAM: "invitation",
  }),
  MILLISECONDS_PER_SECOND: 1000,
  // AS-12: a new invitation only 24 hours after the last one.
  RESEND_COOLDOWN_MS: 86_400_000,
} as const);

// Fields of customerInvitations/{tokenHash} that the queries use.
export const CUSTOMER_INVITATION_FIELD = Object.freeze({
  BUSINESS_ID: "businessId",
  CUSTOMER_ID: "customerId",
  USED_AT: "usedAt",
} as const);
