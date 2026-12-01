import type { Auth } from "firebase-admin/auth";
import {
  CUSTOMER_INVITATION_ERROR,
  CUSTOMER_INVITATION_ERROR_REASON,
} from "../../customers/constants/CustomerInvitationError.constants.js";
import {
  findUsableCustomerInvitation,
  linkInvitedCustomer,
} from "../../customers/utils/customerInvitationAccess.js";
import { CallableFailure } from "../../shared/CallableFailure.js";
import { FIREBASE_AUTH_ERROR_CODE } from "../../shared/constants/FirebaseAuthErrorCode.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { USER_ROLE } from "../../shared/constants/UserRole.constants.js";
import { hasErrorCode } from "../../shared/hasErrorCode.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import { parseCallablePayload } from "../../shared/parseCallablePayload.js";
import type { NullableRef } from "../../shared/types/Nullable.js";
import {
  CUSTOMER_SIGN_UP,
  CUSTOMER_SIGN_UP_ERROR,
  VERIFICATION_EMAIL_STATUS,
} from "../constants/CustomerSignUp.constants.js";
import type {
  CompleteCustomerSignUpResponse,
  SendVerificationEmail,
} from "../models/CompleteCustomerSignUp.mutation.js";
import { completeCustomerSignUpPayloadSchema } from "../models/CompleteCustomerSignUp.schema.js";

/**
 * The shared input plus what only this handler needs, built by the onCall
 * wrapper and by the Vercel dispatcher (Q8).
 */
export interface CompleteCustomerSignUpInput extends CallableHandlerInput {
  readonly auth: Auth;
  readonly sendVerificationEmail: SendVerificationEmail;
  /** Throws (permission-denied / unavailable) when Google rejects the token. */
  readonly verifyRecaptcha: (recaptchaToken: string) => Promise<void>;
}

const createAccount = async (
  auth: Auth,
  email: string,
  password: string,
  fullName: string,
): Promise<NullableRef<string>> => {
  try {
    const newUser = await auth.createUser({
      displayName: fullName,
      email,
      emailVerified: false,
      password,
    });
    return newUser.uid;
  } catch (error) {
    // AC-KAN-123-06: the existing account is left as it is.
    if (hasErrorCode(error, FIREBASE_AUTH_ERROR_CODE.EMAIL_ALREADY_EXISTS)) {
      return null;
    }
    throw error;
  }
};

// KAN-97 §3.5: before creating anything, the invitation must still work and
// its email must be the one of the account (D5).
const assertInvitationForSignUp = async (
  input: Pick<CompleteCustomerSignUpInput, "firestore" | "now">,
  invitationToken: string,
  email: string,
): Promise<void> => {
  const invitation = await findUsableCustomerInvitation(
    input.firestore,
    invitationToken,
    input.now,
  );
  if (!invitation) {
    throw new CallableFailure(
      "failed-precondition",
      CUSTOMER_INVITATION_ERROR.INVITATION_INVALID,
      { reason: CUSTOMER_INVITATION_ERROR_REASON.INVITATION_INVALID },
    );
  }
  if (invitation.email !== email) {
    throw new CallableFailure(
      "invalid-argument",
      CUSTOMER_INVITATION_ERROR.EMAIL_MISMATCH,
      { reason: CUSTOMER_INVITATION_ERROR_REASON.EMAIL_MISMATCH },
    );
  }
};

// Creates a customer account (KAN-123): the Auth user, the role claim and
// users/{uid}. No business-scoped Customer is created (AS-2), unless the
// visitor came through a business invitation: then the new account is
// linked to that customer record (KAN-97). If the claim or the document
// fail, the new Auth user is deleted so the visitor can try again with the
// same email (cloud-functions-standards, Auth rollback).
export const handleCompleteCustomerSignUp = async ({
  auth,
  firestore,
  now,
  payload,
  sendVerificationEmail,
  verifyRecaptcha,
}: CompleteCustomerSignUpInput): Promise<CompleteCustomerSignUpResponse> => {
  const signUpPayload = parseCallablePayload(
    completeCustomerSignUpPayloadSchema,
    payload,
    CUSTOMER_SIGN_UP_ERROR.INVALID_PAYLOAD,
  );
  await verifyRecaptcha(signUpPayload.recaptchaToken);
  const { invitationToken } = signUpPayload;
  if (invitationToken) {
    await assertInvitationForSignUp(
      { firestore, now },
      invitationToken,
      signUpPayload.email,
    );
  }

  const userId = await createAccount(
    auth,
    signUpPayload.email,
    signUpPayload.password,
    signUpPayload.fullName,
  );
  // AS-4: the same answer as a new account, and no email to the existing one.
  // An existing account is never linked to an invitation (KAN-97 D6).
  if (!userId) return { verificationEmail: VERIFICATION_EMAIL_STATUS.SENT };

  try {
    await auth.setCustomUserClaims(userId, { role: USER_ROLE.CUSTOMER });
    await firestore.collection(FIRESTORE_COLLECTION.USERS).doc(userId).create({
      // A `Date`, not a Timestamp of this package: the Vercel dispatcher
      // may load another copy of firebase-admin (Q8).
      createdAt: now,
      email: signUpPayload.email,
      fullName: signUpPayload.fullName,
      language: signUpPayload.language,
      phone: signUpPayload.phone,
      role: USER_ROLE.CUSTOMER,
      theme: CUSTOMER_SIGN_UP.DEFAULT_THEME,
      uid: userId,
    });
  } catch (error) {
    await auth.deleteUser(userId).catch(() => undefined);
    throw error;
  }

  // KAN-97 D4: if the link cannot be made any more (used by another sign-up,
  // the record changed or the write failed), the account stays unlinked.
  if (invitationToken) {
    await linkInvitedCustomer(firestore, invitationToken, userId, now).catch(
      () => false,
    );
  }

  const isEmailSent = await sendVerificationEmail(
    userId,
    signUpPayload.language,
    signUpPayload.continueUrl,
  );
  return {
    verificationEmail: isEmailSent
      ? VERIFICATION_EMAIL_STATUS.SENT
      : VERIFICATION_EMAIL_STATUS.SEND_FAILED,
  };
};
