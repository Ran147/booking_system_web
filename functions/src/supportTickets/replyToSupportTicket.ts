import { onCall } from "firebase-functions/v2/https";
import { firestore } from "../shared/firebaseAdmin.js";
import {
  createGmailSendMail,
  readGmailCredentials,
} from "../shared/mail/gmailSendMail.js";
import { toHttpsError } from "../shared/toHttpsError.js";
import { handleReplyToSupportTicket } from "./handlers/handleReplyToSupportTicket.js";
import type {
  ReplyToSupportTicketPayload,
  ReplyToSupportTicketResponse,
} from "./models/ReplyToSupportTicket.mutation.js";

// The callable runs in the Emulator Suite; production runs the same shared
// handler through the Vercel dispatcher (Q8) with the Q11 Gmail adapter.
export const replyToSupportTicket = onCall<
  ReplyToSupportTicketPayload,
  Promise<ReplyToSupportTicketResponse>
>(async (request) => {
  const gmailCredentials = readGmailCredentials(process.env);
  const sendMail = gmailCredentials
    ? createGmailSendMail(gmailCredentials)
    : null;

  try {
    return await handleReplyToSupportTicket({
      caller: request.auth
        ? {
            email:
              typeof request.auth.token.email === "string"
                ? request.auth.token.email
                : null,
            role: request.auth.token.role,
            uid: request.auth.uid,
          }
        : null,
      firestore,
      now: new Date(),
      payload: request.data,
      sendMail,
    });
  } catch (error) {
    throw toHttpsError(error);
  }
});
