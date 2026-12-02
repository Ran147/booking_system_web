import { onCall } from "firebase-functions/v2/https";
import { handleUpdateCustomer } from "./handlers/handleUpdateCustomer.js";
import type {
  UpdateCustomerPayload,
  UpdateCustomerResponse,
} from "./models/UpdateCustomer.mutation.js";
import { assertHasBusinessPermission } from "../shared/assertHasBusinessPermission.js";
import { COLLABORATOR_PERMISSION } from "../shared/constants/CollaboratorPermission.constants.js";
import { firestore } from "../shared/firebaseAdmin.js";
import { toHttpsError } from "../shared/toHttpsError.js";

// The callable runs only in the Emulator Suite; production runs the same
// handler through the Vercel dispatcher (Q8), which checks the caller the
// same way before.
export const updateCustomer = onCall<
  UpdateCustomerPayload,
  Promise<UpdateCustomerResponse>
>(async (request) => {
  await assertHasBusinessPermission(
    request.auth,
    String(request.data?.businessId ?? ""),
    COLLABORATOR_PERMISSION.MANAGE_CUSTOMERS,
  );
  try {
    return await handleUpdateCustomer({
      caller: request.auth
        ? { role: request.auth.token.role, uid: request.auth.uid }
        : null,
      payload: request.data,
      firestore,
      now: new Date(),
    });
  } catch (error) {
    throw toHttpsError(error);
  }
});
