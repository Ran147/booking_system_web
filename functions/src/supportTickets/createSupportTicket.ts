import { onCall } from "firebase-functions/v2/https";
import { firestore } from "../shared/firebaseAdmin.js";
import { toHttpsError } from "../shared/toHttpsError.js";
import { handleCreateSupportTicket } from "./handlers/handleCreateSupportTicket.js";
import type {
  CreateSupportTicketPayload,
  CreateSupportTicketResponse,
} from "./models/CreateSupportTicket.mutation.js";

// The callable runs in the Emulator Suite; production runs the same shared
// handler through the Vercel dispatcher (Q8).
export const createSupportTicket = onCall<
  CreateSupportTicketPayload,
  Promise<CreateSupportTicketResponse>
>(async (request) => {
  const claimBusinessId =
    request.auth?.token?.businessId ?? request.auth?.token?.business_id;

  try {
    return await handleCreateSupportTicket({
      caller: request.auth
        ? {
            businessId:
              typeof claimBusinessId === "string" ? claimBusinessId : null,
            email:
              typeof request.auth.token.email === "string"
                ? request.auth.token.email
                : null,
            role: request.auth.token.role,
            uid: request.auth.uid,
          }
        : null,
      firestore,
      payload: request.data,
    });
  } catch (error) {
    throw toHttpsError(error);
  }
});
