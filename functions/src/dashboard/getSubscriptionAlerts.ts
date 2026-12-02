import { onCall } from "firebase-functions/v2/https";
import { handleGetSubscriptionAlerts } from "./handlers/handleGetSubscriptionAlerts.js";
import type {
  GetSubscriptionAlertsPayload,
  GetSubscriptionAlertsResponse,
} from "./models/GetSubscriptionAlerts.query.js";
import { firestore } from "../shared/firebaseAdmin.js";
import { toHttpsError } from "../shared/toHttpsError.js";

// The callable runs in the Emulator Suite; production runs the same handler
// through the Vercel dispatcher (Q8) with the same super_admin role check.
export const getSubscriptionAlerts = onCall<
  GetSubscriptionAlertsPayload,
  Promise<GetSubscriptionAlertsResponse>
>(async (request) => {
  try {
    return await handleGetSubscriptionAlerts({
      caller: request.auth
        ? { role: request.auth.token.role, uid: request.auth.uid }
        : null,
      firestore,
      now: new Date(),
      payload: request.data ?? {},
    });
  } catch (error) {
    throw toHttpsError(error);
  }
});
