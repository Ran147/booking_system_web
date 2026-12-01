// Messages and reasons of the sign-up through an invitation (KAN-97, spec
// §3.5). The client maps the reason to its translated message; the message is
// for logs.
export const CUSTOMER_INVITATION_ERROR = Object.freeze({
  EMAIL_MISMATCH: "invitation_email_mismatch",
  INVALID_PAYLOAD: "invitationToken is required",
  INVITATION_INVALID: "invitation_invalid",
} as const);

// Mirror of CUSTOMER_INVITATION_ERROR_REASON in
// src/modules/customer/features/customer-sign-up/constants — keep in sync.
export const CUSTOMER_INVITATION_ERROR_REASON = Object.freeze({
  EMAIL_MISMATCH: "invitationEmailMismatch",
  INVITATION_INVALID: "invitationInvalid",
} as const);
