// Invite a customer to create their account (KAN-97, spec
// 2026-11-30-US-KAN-97 §3.6).

// Mirror of INVITE_CUSTOMER_ERROR_REASON
// (functions/src/customers/constants) — keep in sync.
export const INVITE_CUSTOMER_ERROR_REASON = Object.freeze({
  ALREADY_REGISTERED: "alreadyRegistered",
  BUSINESS_READ_ONLY: "businessReadOnly",
  CUSTOMER_BLOCKED: "customerBlocked",
  EMAIL_NOT_SENT: "emailNotSent",
  EMAIL_REQUIRED: "emailRequired",
  TOO_SOON: "tooSoon",
} as const);

export type InviteCustomerErrorReason =
  (typeof INVITE_CUSTOMER_ERROR_REASON)[keyof typeof INVITE_CUSTOMER_ERROR_REASON];

export const CUSTOMER_INVITE_MESSAGE_KEY = Object.freeze({
  ALREADY_REGISTERED: "business:customers.invite.alreadyRegisteredError",
  BLOCKED: "business:customers.invite.blockedError",
  EMAIL_NOT_SENT: "common:errors.unknown",
  EMAIL_REQUIRED: "business:customers.invite.emailRequiredError",
  READ_ONLY: "business:errors.readOnly",
  TOO_SOON: "business:customers.invite.tooSoonError",
} as const);

// AS-12: a new invitation only 24 hours after the last one. Mirror of
// CUSTOMER_INVITATION.RESEND_COOLDOWN_MS (functions/src/customers) — keep in
// sync.
export const CUSTOMER_INVITE_RESEND_COOLDOWN_MS = 86_400_000;

export const CUSTOMER_INVITE_MILLISECONDS_PER_SECOND = 1000;
