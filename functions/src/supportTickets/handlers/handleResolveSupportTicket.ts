import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { CallableFailure } from "../../shared/CallableFailure.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { SUPPORT_TICKET_STATUS } from "../../shared/constants/SupportTicketStatus.constants.js";
import { USER_ROLE } from "../../shared/constants/UserRole.constants.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import { RESOLVE_SUPPORT_TICKET_ERROR } from "../constants/ResolveSupportTicketError.constants.js";
import type { ResolveSupportTicketResponse } from "../models/ResolveSupportTicket.mutation.js";
import { resolveSupportTicketPayloadSchema } from "../models/ResolveSupportTicket.schema.js";

const readResolvedDate = (rawValue: unknown, fallbackDate: Date): Date => {
  if (
    rawValue &&
    typeof rawValue === "object" &&
    "toDate" in rawValue &&
    typeof rawValue.toDate === "function"
  ) {
    return rawValue.toDate() as Date;
  }
  if (rawValue instanceof Date) {
    return rawValue;
  }
  return fallbackDate;
};

export const handleResolveSupportTicket = async ({
  caller,
  firestore,
  now,
  payload,
}: CallableHandlerInput): Promise<ResolveSupportTicketResponse> => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      RESOLVE_SUPPORT_TICKET_ERROR.UNAUTHENTICATED,
    );
  }

  if (caller.role !== USER_ROLE.SUPER_ADMIN) {
    throw new CallableFailure(
      "permission-denied",
      RESOLVE_SUPPORT_TICKET_ERROR.UNAUTHORIZED,
    );
  }

  const parsedPayload = resolveSupportTicketPayloadSchema.safeParse(payload);
  if (!parsedPayload.success) {
    throw new CallableFailure(
      "invalid-argument",
      RESOLVE_SUPPORT_TICKET_ERROR.INVALID_PAYLOAD,
    );
  }

  const { ticketId } = parsedPayload.data;
  const ticketReference = firestore
    .collection(FIRESTORE_COLLECTION.SUPPORT_TICKETS)
    .doc(ticketId);

  const ticketSnapshot = await ticketReference.get();
  if (!ticketSnapshot.exists) {
    throw new CallableFailure(
      "not-found",
      RESOLVE_SUPPORT_TICKET_ERROR.TICKET_NOT_FOUND,
    );
  }

  const ticketData = ticketSnapshot.data();
  if (ticketData?.status === SUPPORT_TICKET_STATUS.RESOLVED) {
    const existingResolvedDate = readResolvedDate(ticketData.resolvedAt, now);
    return {
      resolvedAt: existingResolvedDate.toISOString(),
      status: SUPPORT_TICKET_STATUS.RESOLVED,
      ticketId,
    };
  }

  await ticketReference.update({
    resolvedAt: Timestamp.fromDate(now),
    status: SUPPORT_TICKET_STATUS.RESOLVED,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    resolvedAt: now.toISOString(),
    status: SUPPORT_TICKET_STATUS.RESOLVED,
    ticketId,
  };
};
