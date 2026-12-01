import type { CustomerSignUpFormValues } from "../models/CustomerSignUpForm.schema";

// Mirror of CUSTOMER_INVITATION_ERROR_REASON in
// functions/src/customers/constants — keep in sync (KAN-97).
export const CUSTOMER_INVITATION_ERROR_REASON = Object.freeze({
  EMAIL_MISMATCH: "invitationEmailMismatch",
  INVITATION_INVALID: "invitationInvalid",
} as const);

export type CustomerInvitationErrorReason =
  (typeof CUSTOMER_INVITATION_ERROR_REASON)[keyof typeof CUSTOMER_INVITATION_ERROR_REASON];

// What the sign-up page knows about the invitation of its link (KAN-97,
// spec §3.5).
export const CUSTOMER_INVITATION_STATE = Object.freeze({
  INVALID: "invalid",
  LOADING: "loading",
  NETWORK_ERROR: "networkError",
  NONE: "none",
  VALID: "valid",
} as const);

export type CustomerInvitationState =
  (typeof CUSTOMER_INVITATION_STATE)[keyof typeof CUSTOMER_INVITATION_STATE];

// The query of the invitation link. Mirror of CUSTOMER_INVITATION.LINK
// .TOKEN_PARAM in functions/src/customers — keep in sync.
export const CUSTOMER_SIGN_UP_SEARCH_PARAM = Object.freeze({
  INVITATION: "invitation",
} as const);

// Fields of the callable error details the sign-up reads.
export const CUSTOMER_SIGN_UP_ERROR_DETAIL = Object.freeze({
  REASON: "reason",
} as const);

// Mirror of VERIFICATION_EMAIL_STATUS in
// functions/src/auth/constants/CustomerSignUp.constants.ts — keep in sync.
export const VERIFICATION_EMAIL_STATUS = Object.freeze({
  SEND_FAILED: "sendFailed",
  SENT: "sent",
} as const);

export type VerificationEmailStatus =
  (typeof VERIFICATION_EMAIL_STATUS)[keyof typeof VERIFICATION_EMAIL_STATUS];

export const DEFAULT_CUSTOMER_SIGN_UP_FORM_VALUES: CustomerSignUpFormValues =
  Object.freeze({
    email: "",
    fullName: "",
    password: "",
    phone: "",
  });
