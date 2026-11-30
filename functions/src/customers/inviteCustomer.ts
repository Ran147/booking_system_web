import { onCall } from "firebase-functions/v2/https";
import { handleInviteCustomer } from "./handlers/handleInviteCustomer.js";
import type {
  InviteCustomerPayload,
  InviteCustomerResponse,
  SendCustomerInvitationEmail,
} from "./models/InviteCustomer.mutation.js";
import { createCustomerInvitationSender } from "./utils/customerInvitationEmail.js";
import { assertHasBusinessPermission } from "../shared/assertHasBusinessPermission.js";
import { COLLABORATOR_PERMISSION } from "../shared/constants/CollaboratorPermission.constants.js";
import { firestore } from "../shared/firebaseAdmin.js";
import {
  createGmailSendMail,
  readGmailCredentials,
} from "../shared/mail/gmailSendMail.js";
import { resolveAppBaseUrl } from "../shared/resolveAppBaseUrl.js";
import { toHttpsError } from "../shared/toHttpsError.js";
import type { NullableUndefined } from "../shared/types/Nullable.js";

// Gmail from the GMAIL_* variables, with links on this app's origin (Q11).
// Undefined when either is missing: the invitation then fails (§3.4).
const createSender = (
  originHeader: unknown,
): NullableUndefined<SendCustomerInvitationEmail> => {
  const credentials = readGmailCredentials(process.env);
  const baseUrl = resolveAppBaseUrl(
    typeof originHeader === "string" ? originHeader : null,
    process.env,
  );
  return credentials && baseUrl
    ? createCustomerInvitationSender({
        baseUrl,
        sendMail: createGmailSendMail(credentials),
      })
    : undefined;
};

// The callable runs only in the Emulator Suite; production runs the same
// handler through the Vercel dispatcher (Q8), which checks the caller the
// same way before.
export const inviteCustomer = onCall<
  InviteCustomerPayload,
  Promise<InviteCustomerResponse>
>(async (request) => {
  await assertHasBusinessPermission(
    request.auth,
    String(request.data?.businessId ?? ""),
    COLLABORATOR_PERMISSION.MANAGE_CUSTOMERS,
  );
  try {
    return await handleInviteCustomer({
      caller: request.auth
        ? { role: request.auth.token.role, uid: request.auth.uid }
        : null,
      payload: request.data,
      firestore,
      now: new Date(),
      sendInvitationEmail: createSender(request.rawRequest?.headers?.origin),
    });
  } catch (error) {
    throw toHttpsError(error);
  }
});
