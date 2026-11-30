// Messages and reasons of inviteCustomer (KAN-97). The client maps the
// reason to its translated message; the message is for logs.
export const INVITE_CUSTOMER_ERROR = Object.freeze({
  ALREADY_REGISTERED: "customer_already_registered",
  BUSINESS_NOT_FOUND: "business_not_found",
  BUSINESS_READ_ONLY: "business_read_only",
  BUSINESS_SLUG_MISSING: "business_slug_missing",
  CUSTOMER_BLOCKED: "customer_blocked",
  CUSTOMER_NOT_FOUND: "customer_not_found",
  EMAIL_NOT_SENT: "invitation_email_not_sent",
  EMAIL_REQUIRED: "customer_email_required",
  INVALID_PAYLOAD: "invalid_payload",
  TOO_SOON: "invitation_too_soon",
  UNAUTHENTICATED: "unauthenticated",
} as const);

// Mirror of INVITE_CUSTOMER_ERROR_REASON in
// src/modules/business/features/customers/constants — keep in sync.
export const INVITE_CUSTOMER_ERROR_REASON = Object.freeze({
  ALREADY_REGISTERED: "alreadyRegistered",
  BUSINESS_READ_ONLY: "businessReadOnly",
  CUSTOMER_BLOCKED: "customerBlocked",
  EMAIL_NOT_SENT: "emailNotSent",
  EMAIL_REQUIRED: "emailRequired",
  TOO_SOON: "tooSoon",
} as const);
