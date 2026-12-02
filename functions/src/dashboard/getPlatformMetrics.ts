import { onCall } from "firebase-functions/v2/https";
import { handleGetPlatformMetrics } from "./handlers/handleGetPlatformMetrics.js";
import type {
  GetPlatformMetricsPayload,
  GetPlatformMetricsResponse,
} from "./models/GetPlatformMetrics.query.js";
import { firestore } from "../shared/firebaseAdmin.js";
import { toHttpsError } from "../shared/toHttpsError.js";

// The callable runs in the Emulator Suite; production runs the same handler
// through the Vercel dispatcher (Q8) with the same super_admin role check.
export const getPlatformMetrics = onCall<
  GetPlatformMetricsPayload,
  Promise<GetPlatformMetricsResponse>
>(async (request) => {
  try {
    return await handleGetPlatformMetrics({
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
