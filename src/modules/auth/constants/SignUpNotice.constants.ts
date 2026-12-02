// Messages sign-in shows once after a sign-up (AC-KAN-27-01, AC-KAN-127-01,
// AC-KAN-126-01, AC-KAN-126-04).
export const SIGN_UP_NOTICE_MESSAGE_KEY = Object.freeze({
  CUSTOMER_SUCCESS: "customer:signUp.success",
  CUSTOMER_VERIFICATION_SEND_FAILED: "customer:signUp.verification.sendFailed",
  CUSTOMER_VERIFICATION_SENT: "customer:signUp.verification.sent",
  SUBSCRIBER_SUCCESS: "landing:subscriberSignUp.success",
} as const);

export type SignUpNoticeMessageKey =
  (typeof SIGN_UP_NOTICE_MESSAGE_KEY)[keyof typeof SIGN_UP_NOTICE_MESSAGE_KEY];
