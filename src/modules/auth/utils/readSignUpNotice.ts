import { USER_ROLE } from "@/domain";
import type { Nullable } from "@/types";
import {
  SIGN_UP_NOTICE_MESSAGE_KEY,
  type SignUpNoticeMessageKey,
} from "../constants/SignUpNotice.constants";
import type { SignUpNotice } from "../models/signIn.model";

const readVerificationMessageKey = (
  locationState: object,
): Nullable<SignUpNoticeMessageKey> => {
  const verificationEmailSent: unknown = Reflect.get(
    locationState,
    "verificationEmailSent",
  );
  if (typeof verificationEmailSent !== "boolean") return null;
  return verificationEmailSent
    ? SIGN_UP_NOTICE_MESSAGE_KEY.CUSTOMER_VERIFICATION_SENT
    : SIGN_UP_NOTICE_MESSAGE_KEY.CUSTOMER_VERIFICATION_SEND_FAILED;
};

// location.state is whatever the previous page sent: only a non-empty
// signUpEmail string counts as a finished sign-up (AC-KAN-27-01).
export const readSignUpNotice = (
  locationState: unknown,
): Nullable<SignUpNotice> => {
  if (typeof locationState !== "object" || locationState === null) return null;
  const signUpEmail: unknown = Reflect.get(locationState, "signUpEmail");
  if (typeof signUpEmail !== "string" || signUpEmail.length === 0) return null;

  const isCustomer =
    Reflect.get(locationState, "signUpRole") === USER_ROLE.CUSTOMER;

  return {
    email: signUpEmail,
    successMessageKey: isCustomer
      ? SIGN_UP_NOTICE_MESSAGE_KEY.CUSTOMER_SUCCESS
      : SIGN_UP_NOTICE_MESSAGE_KEY.SUBSCRIBER_SUCCESS,
    verificationMessageKey: isCustomer
      ? readVerificationMessageKey(locationState)
      : null,
  };
};
