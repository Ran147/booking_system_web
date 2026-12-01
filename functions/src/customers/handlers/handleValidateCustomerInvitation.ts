import { CallableFailure } from "../../shared/CallableFailure.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import { parseCallablePayload } from "../../shared/parseCallablePayload.js";
import {
  CUSTOMER_INVITATION_ERROR,
  CUSTOMER_INVITATION_ERROR_REASON,
} from "../constants/CustomerInvitationError.constants.js";
import type { ValidateCustomerInvitationResponse } from "../models/ValidateCustomerInvitation.mutation.js";
import { validateCustomerInvitationPayloadSchema } from "../models/ValidateCustomerInvitation.schema.js";
import { findUsableCustomerInvitation } from "../utils/customerInvitationAccess.js";

/**
 * Says whether the link of a customer invitation still works, before the
 * sign-up page locks the email (KAN-97, spec §3.5). Public: the visitor has no
 * account yet. A used, invalidated or expired link, or a customer that
 * already has an account or was anonymized, all answer the same
 * `invitationInvalid`.
 *
 * Shared by the `validateCustomerInvitation` callable and the Vercel
 * dispatcher (Q8).
 */
export const handleValidateCustomerInvitation = async ({
  payload,
  firestore,
  now,
}: CallableHandlerInput): Promise<ValidateCustomerInvitationResponse> => {
  const { invitationToken } = parseCallablePayload(
    validateCustomerInvitationPayloadSchema,
    payload,
    CUSTOMER_INVITATION_ERROR.INVALID_PAYLOAD,
  );

  const invitation = await findUsableCustomerInvitation(
    firestore,
    invitationToken,
    now,
  );
  if (!invitation) {
    throw new CallableFailure(
      "failed-precondition",
      CUSTOMER_INVITATION_ERROR.INVITATION_INVALID,
      { reason: CUSTOMER_INVITATION_ERROR_REASON.INVITATION_INVALID },
    );
  }

  return {
    businessName: invitation.businessName,
    businessSlug: invitation.businessSlug,
    email: invitation.email,
  };
};
