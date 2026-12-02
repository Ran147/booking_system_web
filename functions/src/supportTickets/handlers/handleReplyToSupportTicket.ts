import { randomUUID } from "node:crypto";
import {
  FieldValue,
  Timestamp,
  type Firestore,
} from "firebase-admin/firestore";
import { CallableFailure } from "../../shared/CallableFailure.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { SUPPORT_TICKET_STATUS } from "../../shared/constants/SupportTicketStatus.constants.js";
import { USER_ROLE } from "../../shared/constants/UserRole.constants.js";
import { escapeHtml } from "../../shared/escapeHtml.js";
import type { SendMail } from "../../shared/models/Mail.model.js";
import type { Nullable } from "../../shared/types/Nullable.js";
import { REPLY_TO_SUPPORT_TICKET_ERROR } from "../constants/ReplyToSupportTicketError.constants.js";
import { SUPPORT_TICKET_ENV_FLAG } from "../constants/SupportTicketLimits.constants.js";
import type { ReplyToSupportTicketResponse } from "../models/ReplyToSupportTicket.mutation.js";
import { replyToSupportTicketPayloadSchema } from "../models/ReplyToSupportTicket.schema.js";

export interface SupportTicketReplyCaller {
  readonly email: Nullable<string>;
  readonly role: unknown;
  readonly uid: string;
}

export interface HandleReplyToSupportTicketInput {
  readonly caller: Nullable<SupportTicketReplyCaller>;
  readonly firestore: Firestore;
  readonly now: Date;
  readonly payload: unknown;
  readonly sendMail: Nullable<SendMail>;
}

const SUPPORT_EMAIL_SUBJECT_PREFIX = "Respuesta a tu ticket de soporte:";

const buildSupportReplyEmailHtml = (
  ticketSubject: string,
  replyBody: string,
): string => {
  const escapedSubject = escapeHtml(ticketSubject);
  const escapedBody = escapeHtml(replyBody).replaceAll("\n", "<br />");

  return `<p>Hemos respondido a tu consulta de soporte: <strong>${escapedSubject}</strong></p><p>${escapedBody}</p>`;
};

const buildSupportReplyEmailText = (
  ticketSubject: string,
  replyBody: string,
): string =>
  `Hemos respondido a tu consulta de soporte: ${ticketSubject}\n\n${replyBody}`;

export const handleReplyToSupportTicket = async ({
  caller,
  firestore,
  now,
  payload,
  sendMail,
}: HandleReplyToSupportTicketInput): Promise<ReplyToSupportTicketResponse> => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      REPLY_TO_SUPPORT_TICKET_ERROR.UNAUTHENTICATED,
    );
  }

  if (caller.role !== USER_ROLE.SUPER_ADMIN) {
    throw new CallableFailure(
      "permission-denied",
      REPLY_TO_SUPPORT_TICKET_ERROR.UNAUTHORIZED,
    );
  }

  const callerUid = caller.uid.trim();
  const callerEmail = caller.email?.trim() ?? "";
  if (!callerUid || !callerEmail) {
    throw new CallableFailure(
      "failed-precondition",
      REPLY_TO_SUPPORT_TICKET_ERROR.MISSING_CALLER_IDENTITY,
    );
  }

  const parsedPayload = replyToSupportTicketPayloadSchema.safeParse(payload);
  if (!parsedPayload.success) {
    throw new CallableFailure(
      "invalid-argument",
      REPLY_TO_SUPPORT_TICKET_ERROR.INVALID_PAYLOAD,
    );
  }

  const { body, ticketId } = parsedPayload.data;

  const ticketReference = firestore
    .collection(FIRESTORE_COLLECTION.SUPPORT_TICKETS)
    .doc(ticketId);

  const ticketSnapshot = await ticketReference.get();
  if (!ticketSnapshot.exists) {
    throw new CallableFailure(
      "not-found",
      REPLY_TO_SUPPORT_TICKET_ERROR.TICKET_NOT_FOUND,
    );
  }

  const ticketData = ticketSnapshot.data();
  if (ticketData?.status === SUPPORT_TICKET_STATUS.RESOLVED) {
    throw new CallableFailure(
      "failed-precondition",
      REPLY_TO_SUPPORT_TICKET_ERROR.ALREADY_RESOLVED,
    );
  }

  const ownerEmail =
    typeof ticketData?.ownerEmail === "string"
      ? ticketData.ownerEmail.trim()
      : "";
  const ticketSubject =
    typeof ticketData?.subject === "string" &&
    ticketData.subject.trim().length > 0
      ? ticketData.subject.trim()
      : ticketId;

  let emailFailed = true;
  const shouldAttemptEmail =
    ownerEmail.length > 0 &&
    sendMail !== null &&
    sendMail !== undefined &&
    process.env.SIMULATE_EMAIL_FAILURE !== SUPPORT_TICKET_ENV_FLAG.TRUE;

  if (shouldAttemptEmail) {
    try {
      await sendMail({
        html: buildSupportReplyEmailHtml(ticketSubject, body),
        subject: `${SUPPORT_EMAIL_SUBJECT_PREFIX} ${ticketSubject}`,
        text: buildSupportReplyEmailText(ticketSubject, body),
        to: ownerEmail,
      });
      emailFailed = false;
    } catch {
      emailFailed = true;
    }
  }

  const replyId = randomUUID();
  const newReply = {
    body,
    emailFailed,
    id: replyId,
    sentAt: Timestamp.fromDate(now),
    sentByEmail: callerEmail,
    sentByUserId: callerUid,
  };

  const currentStatus =
    typeof ticketData?.status === "string"
      ? ticketData.status
      : SUPPORT_TICKET_STATUS.IN_PROGRESS;
  const nextStatus =
    currentStatus === SUPPORT_TICKET_STATUS.OPEN
      ? SUPPORT_TICKET_STATUS.IN_PROGRESS
      : currentStatus;

  await ticketReference.update({
    replies: FieldValue.arrayUnion(newReply),
    status: nextStatus,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    reply: {
      body: newReply.body,
      emailFailed: newReply.emailFailed,
      id: newReply.id,
      sentAt: now.toISOString(),
      sentByEmail: newReply.sentByEmail,
      sentByUserId: newReply.sentByUserId,
    },
    status: nextStatus,
  };
};
