import { onCall } from "firebase-functions/v2/https";
import { firestore } from "../shared/firebaseAdmin.js";
import { toHttpsError } from "../shared/toHttpsError.js";
import { handleResolveSupportTicket } from "./handlers/handleResolveSupportTicket.js";
import type {
  ResolveSupportTicketPayload,
  ResolveSupportTicketResponse,
} from "./models/ResolveSupportTicket.mutation.js";

// The callable runs in the Emulator Suite; production runs the same shared
// handler through the Vercel dispatcher (Q8).
export const resolveSupportTicket = onCall<
  ResolveSupportTicketPayload,
  Promise<ResolveSupportTicketResponse>
>(async (request) => {
  try {
    return await handleResolveSupportTicket({
      caller: request.auth
        ? { role: request.auth.token.role, uid: request.auth.uid }
        : null,
      firestore,
      now: new Date(),
      payload: request.data,
    });
  } catch (error) {
    throw toHttpsError(error);
  }
});
