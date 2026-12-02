import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { CallableFailure } from "../../shared/CallableFailure.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { SUPPORT_TICKET_STATUS } from "../../shared/constants/SupportTicketStatus.constants.js";
import { USER_ROLE } from "../../shared/constants/UserRole.constants.js";
import type { Nullable } from "../../shared/types/Nullable.js";
import { CREATE_SUPPORT_TICKET_ERROR } from "../constants/CreateSupportTicketError.constants.js";
import type { CreateSupportTicketResponse } from "../models/CreateSupportTicket.mutation.js";
import { createSupportTicketPayloadSchema } from "../models/CreateSupportTicket.schema.js";

export interface CreateSupportTicketCaller {
  readonly businessId: Nullable<string>;
  readonly email: Nullable<string>;
  readonly role: unknown;
  readonly uid: string;
}

export interface HandleCreateSupportTicketInput {
  readonly caller: Nullable<CreateSupportTicketCaller>;
  readonly firestore: Firestore;
  readonly payload: unknown;
}

export const handleCreateSupportTicket = async ({
  caller,
  firestore,
  payload,
}: HandleCreateSupportTicketInput): Promise<CreateSupportTicketResponse> => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      CREATE_SUPPORT_TICKET_ERROR.UNAUTHENTICATED,
    );
  }

  const parsedPayload = createSupportTicketPayloadSchema.safeParse(payload);
  if (!parsedPayload.success) {
    throw new CallableFailure(
      "invalid-argument",
      CREATE_SUPPORT_TICKET_ERROR.INVALID_PAYLOAD,
    );
  }

  const { businessId, message, subject } = parsedPayload.data;

  const isSubscriberRole =
    caller.role === USER_ROLE.SUBSCRIBER ||
    caller.role === USER_ROLE.BUSINESS_OWNER;

  const businessSnapshot = await firestore
    .collection(FIRESTORE_COLLECTION.BUSINESSES)
    .doc(businessId)
    .get();
  const businessData = businessSnapshot.data();

  const matchesClaimBusiness =
    isSubscriberRole && caller.businessId === businessId;
  const matchesOwnerField =
    businessData?.ownerUserId === caller.uid ||
    businessData?.owner_id === caller.uid;

  if (!matchesClaimBusiness && !matchesOwnerField) {
    throw new CallableFailure(
      "permission-denied",
      CREATE_SUPPORT_TICKET_ERROR.PERMISSION_DENIED,
    );
  }

  const businessName =
    typeof businessData?.name === "string" ? businessData.name : "";

  const ownerEmail =
    typeof caller.email === "string" && caller.email.trim().length > 0
      ? caller.email.trim()
      : null;

  const ticketReference = firestore
    .collection(FIRESTORE_COLLECTION.SUPPORT_TICKETS)
    .doc();

  const serverTimestamp = FieldValue.serverTimestamp();

  await ticketReference.set({
    businessId,
    businessName,
    createdAt: serverTimestamp,
    createdByUserId: caller.uid,
    message,
    ownerEmail,
    replies: [],
    resolvedAt: null,
    status: SUPPORT_TICKET_STATUS.OPEN,
    subject,
    updatedAt: serverTimestamp,
  });

  return {
    ticketId: ticketReference.id,
  };
};
