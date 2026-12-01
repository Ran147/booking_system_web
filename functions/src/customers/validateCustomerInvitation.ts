import { onCall } from "firebase-functions/v2/https";
import { handleValidateCustomerInvitation } from "./handlers/handleValidateCustomerInvitation.js";
import type {
  ValidateCustomerInvitationPayload,
  ValidateCustomerInvitationResponse,
} from "./models/ValidateCustomerInvitation.mutation.js";
import { firestore } from "../shared/firebaseAdmin.js";
import { toHttpsError } from "../shared/toHttpsError.js";

// The callable runs only in the Emulator Suite; production runs the same
// handler through the Vercel dispatcher (Q8). Public, like
// validateCollaboratorInvitation: the token cannot be guessed (32 bytes).
export const validateCustomerInvitation = onCall<
  ValidateCustomerInvitationPayload,
  Promise<ValidateCustomerInvitationResponse>
>(async (request) => {
  try {
    return await handleValidateCustomerInvitation({
      caller: null,
      firestore,
      now: new Date(),
      payload: request.data,
    });
  } catch (error) {
    throw toHttpsError(error);
  }
});
