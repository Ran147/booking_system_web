import type { DocumentReference } from "firebase-admin/firestore";
import {
  generateInvitationToken,
  hashInvitationToken,
  readSubscriberLanguage,
  readTimestampMillis,
} from "../../collaborators/utils/collaboratorHelpers.js";
import { CallableFailure } from "../../shared/CallableFailure.js";
import { BUSINESS_STATUS } from "../../shared/constants/BusinessStatus.constants.js";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import { parseCallablePayload } from "../../shared/parseCallablePayload.js";
import type { NullableRef } from "../../shared/types/Nullable.js";
import {
  CUSTOMER_INVITATION,
  CUSTOMER_INVITATION_FIELD,
} from "../constants/CustomerInvitation.constants.js";
import {
  INVITE_CUSTOMER_ERROR,
  INVITE_CUSTOMER_ERROR_REASON,
} from "../constants/InviteCustomerError.constants.js";
import type {
  InviteCustomerResponse,
  SendCustomerInvitationEmail,
} from "../models/InviteCustomer.mutation.js";
import { inviteCustomerPayloadSchema } from "../models/InviteCustomer.schema.js";

/**
 * The shared input plus the email sender, built by the onCall wrapper and by
 * the Vercel dispatcher (Q8, Q11).
 */
export interface InviteCustomerInput extends CallableHandlerInput {
  /** Missing when the email is not configured: the invitation fails. */
  readonly sendInvitationEmail?: SendCustomerInvitationEmail;
}

/** What the transaction read, for the email and the compensation. */
interface CommittedInvitation {
  readonly businessName: string;
  readonly businessSlug: string;
  readonly email: string;
  readonly fullName: string;
  /** Pending links this attempt invalidated (D8), restored if it fails. */
  readonly invalidatedInvitations: readonly DocumentReference[];
  readonly ownerUserId: string;
  readonly previousInvitedAt: unknown;
}

const readString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const rejectInvitation = (
  code: "failed-precondition" | "not-found",
  message: string,
  reason?: string,
): CallableFailure =>
  new CallableFailure(code, message, reason ? { reason } : undefined);

// AS-12: seconds left until a new invitation is allowed; null when allowed.
const readRetryAfterSeconds = (
  invitedAt: unknown,
  now: Date,
): NullableRef<number> => {
  const invitedAtMillis = readTimestampMillis(invitedAt);
  if (invitedAtMillis === null) return null;
  const elapsedMs = now.getTime() - invitedAtMillis;
  if (elapsedMs >= CUSTOMER_INVITATION.RESEND_COOLDOWN_MS) return null;
  return Math.max(
    1,
    Math.ceil(
      (CUSTOMER_INVITATION.RESEND_COOLDOWN_MS - elapsedMs) /
        CUSTOMER_INVITATION.MILLISECONDS_PER_SECOND,
    ),
  );
};

/**
 * The owner or a collaborator with `manage_customers` invites a customer
 * without an account to create one (KAN-97). One transaction checks the
 * business, the customer and the 24-hour wait, invalidates the pending
 * invitations of the customer, stores the new one (only the hash of its
 * token) and sets `invitedAt`. The email goes out after the commit (Q11); if
 * it does not, a second transaction gives `invitedAt` its previous value and
 * invalidates the new invitation (spec KAN-97 §3.4, AC-KAN-97-06).
 *
 * Who may call is checked before: by the onCall wrapper in the emulator and
 * by the Vercel dispatcher (Q8), as for createCustomer.
 */
export const handleInviteCustomer = async ({
  caller,
  payload,
  firestore,
  now,
  sendInvitationEmail,
}: InviteCustomerInput): Promise<InviteCustomerResponse> => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      INVITE_CUSTOMER_ERROR.UNAUTHENTICATED,
    );
  }

  const { businessId, customerId } = parseCallablePayload(
    inviteCustomerPayloadSchema,
    payload,
    INVITE_CUSTOMER_ERROR.INVALID_PAYLOAD,
  );

  const businessReference = firestore
    .collection(FIRESTORE_COLLECTION.BUSINESSES)
    .doc(businessId);
  const customerReference = businessReference
    .collection(FIRESTORE_COLLECTION.CUSTOMERS)
    .doc(customerId);
  const invitationsCollection = firestore.collection(
    FIRESTORE_COLLECTION.CUSTOMER_INVITATIONS,
  );
  const invitationToken = generateInvitationToken();
  const invitationReference = invitationsCollection.doc(
    hashInvitationToken(invitationToken),
  );

  const committed = await firestore.runTransaction(
    async (transaction): Promise<CommittedInvitation> => {
      const [businessSnapshot, customerSnapshot, pendingInvitations] =
        await Promise.all([
          transaction.get(businessReference),
          transaction.get(customerReference),
          transaction.get(
            invitationsCollection
              .where(CUSTOMER_INVITATION_FIELD.BUSINESS_ID, "==", businessId)
              .where(CUSTOMER_INVITATION_FIELD.CUSTOMER_ID, "==", customerId)
              .where(CUSTOMER_INVITATION_FIELD.USED_AT, "==", null),
          ),
        ]);

      const businessData = businessSnapshot.data();
      if (!businessSnapshot.exists || !businessData) {
        throw rejectInvitation(
          "not-found",
          INVITE_CUSTOMER_ERROR.BUSINESS_NOT_FOUND,
        );
      }
      if (businessData.status !== BUSINESS_STATUS.ACTIVE) {
        throw rejectInvitation(
          "failed-precondition",
          INVITE_CUSTOMER_ERROR.BUSINESS_READ_ONLY,
          INVITE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
        );
      }
      // The link is /<slug>/sign-up: without a slug it would point to
      // another host (https://sign-up/), so nothing is sent.
      const businessSlug = readString(businessData.slug);
      if (!businessSlug) {
        throw rejectInvitation(
          "failed-precondition",
          INVITE_CUSTOMER_ERROR.BUSINESS_SLUG_MISSING,
        );
      }

      const customerData = customerSnapshot.data();
      // An anonymized record has no one to invite (KAN-98).
      if (
        !customerSnapshot.exists ||
        !customerData ||
        customerData.anonymizedAt
      ) {
        throw rejectInvitation(
          "not-found",
          INVITE_CUSTOMER_ERROR.CUSTOMER_NOT_FOUND,
        );
      }
      if (customerData.userId) {
        throw rejectInvitation(
          "failed-precondition",
          INVITE_CUSTOMER_ERROR.ALREADY_REGISTERED,
          INVITE_CUSTOMER_ERROR_REASON.ALREADY_REGISTERED,
        );
      }
      if (customerData.status === CUSTOMER_STATUS.BLOCKED) {
        throw rejectInvitation(
          "failed-precondition",
          INVITE_CUSTOMER_ERROR.CUSTOMER_BLOCKED,
          INVITE_CUSTOMER_ERROR_REASON.CUSTOMER_BLOCKED,
        );
      }
      const email = readString(customerData.email).toLowerCase();
      if (!email) {
        throw rejectInvitation(
          "failed-precondition",
          INVITE_CUSTOMER_ERROR.EMAIL_REQUIRED,
          INVITE_CUSTOMER_ERROR_REASON.EMAIL_REQUIRED,
        );
      }

      // Inside the transaction, so two clicks send one email (§3.2).
      const retryAfterSeconds = readRetryAfterSeconds(
        customerData.invitedAt,
        now,
      );
      if (retryAfterSeconds !== null) {
        throw new CallableFailure(
          "resource-exhausted",
          INVITE_CUSTOMER_ERROR.TOO_SOON,
          {
            reason: INVITE_CUSTOMER_ERROR_REASON.TOO_SOON,
            retryAfterSeconds,
          },
        );
      }

      // D8: only one valid link per customer at a time.
      const invalidatedInvitations = pendingInvitations.docs
        .filter((pendingInvitation) => !pendingInvitation.data().invalidatedAt)
        .map((pendingInvitation) => pendingInvitation.ref);
      for (const pendingReference of invalidatedInvitations) {
        transaction.update(pendingReference, { invalidatedAt: now });
      }

      const businessName = readString(businessData.name);
      // Dates are written as Date, not with FieldValue: the Vercel dispatcher
      // runs this handler with the firebase-admin copy of the repository
      // root (Q8, as in handleCreateCustomer).
      transaction.create(invitationReference, {
        businessId,
        businessName,
        businessSlug,
        createdAt: now,
        customerId,
        email,
        expiresAt: new Date(now.getTime() + CUSTOMER_INVITATION.EXPIRY_MS),
        invalidatedAt: null,
        usedAt: null,
        usedByUserId: null,
      });
      transaction.update(customerReference, { invitedAt: now });

      return {
        businessName,
        businessSlug,
        email,
        fullName: readString(customerData.fullName),
        invalidatedInvitations,
        ownerUserId: readString(businessData.ownerUserId),
        previousInvitedAt: customerData.invitedAt ?? null,
      };
    },
  );

  // AS-10: the business has no language of its own; its owner's is used.
  const language = await readSubscriberLanguage(
    firestore,
    committed.ownerUserId,
  );
  const isEmailSent = sendInvitationEmail
    ? await sendInvitationEmail({
        businessName: committed.businessName,
        businessSlug: committed.businessSlug,
        email: committed.email,
        fullName: committed.fullName,
        invitationToken,
        language,
      })
    : false;

  if (!isEmailSent) {
    // §3.4: undo only what this attempt wrote; a later invitation wins. The
    // previous links come back only if this attempt invalidated them, so the
    // customer keeps a working link when the new email never left.
    await firestore.runTransaction(async (transaction) => {
      const [customerSnapshot, ...previousSnapshots] = await Promise.all([
        transaction.get(customerReference),
        ...committed.invalidatedInvitations.map((previousReference) =>
          transaction.get(previousReference),
        ),
      ]);
      transaction.update(invitationReference, { invalidatedAt: now });
      for (const previousSnapshot of previousSnapshots) {
        if (
          readTimestampMillis(previousSnapshot.data()?.invalidatedAt) ===
          now.getTime()
        ) {
          transaction.update(previousSnapshot.ref, { invalidatedAt: null });
        }
      }
      if (
        customerSnapshot.exists &&
        readTimestampMillis(customerSnapshot.data()?.invitedAt) ===
          now.getTime()
      ) {
        transaction.update(customerReference, {
          invitedAt: committed.previousInvitedAt,
        });
      }
    });
    throw new CallableFailure(
      "unavailable",
      INVITE_CUSTOMER_ERROR.EMAIL_NOT_SENT,
      { reason: INVITE_CUSTOMER_ERROR_REASON.EMAIL_NOT_SENT },
    );
  }

  return { customerId, invitedAt: now.toISOString() };
};
