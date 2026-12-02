import type { USER_ROLE } from "@/domain";

/** Who just signed up: the subscriber (KAN-27) or a business's customer (KAN-127). */
export type SignUpRole =
  typeof USER_ROLE.CUSTOMER | typeof USER_ROLE.SUBSCRIBER;

/**
 * Router state that sign-in accepts right after a sign-up. Sign-in fills in
 * the email (AC-KAN-27-01, AC-KAN-127-04) and shows the role's success
 * message once.
 * - `signUpRole`: missing means the subscriber, the first sign-up that used it.
 * - `verificationEmailSent`: only the customer sign-up sends it; false shows
 *   that the verification email could not be sent (AC-KAN-126-04).
 */
export interface SignInLocationState {
  readonly invitationAccepted?: boolean;
  readonly signUpEmail: string;
  readonly signUpRole?: SignUpRole;
  readonly verificationEmailSent?: boolean;
}
