import type {
  DocumentData,
  DocumentReference,
  Firestore,
} from "firebase-admin/firestore";
import {
  hashInvitationToken,
  readTimestampMillis,
} from "../../collaborators/utils/collaboratorHelpers.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import type {
  NullableRef,
  NullableUndefined,
} from "../../shared/types/Nullable.js";

/**
 * A customer invitation that can still be used (spec KAN-97 §3.5).
 * @property businessId - Business of the customer record.
 * @property businessName - Name shown on the sign-up page.
 * @property businessSlug - Slug of the business: the link is valid only there.
 * @property customerId - Customer record the new account is linked to.
 * @property email - Address the invitation was sent to.
 */
export interface UsableCustomerInvitation {
  readonly businessId: string;
  readonly businessName: string;
  readonly businessSlug: string;
  readonly customerId: string;
  readonly email: string;
}

const readString = (value: unknown): string =>
  typeof value === "string" ? value : "";

/** The invitation document of a token: only its hash is stored. */
export const customerInvitationReference = (
  firestore: Firestore,
  invitationToken: string,
): DocumentReference =>
  firestore
    .collection(FIRESTORE_COLLECTION.CUSTOMER_INVITATIONS)
    .doc(hashInvitationToken(invitationToken));

/** The customer record an invitation points to. */
export const invitedCustomerReference = (
  firestore: Firestore,
  invitation: UsableCustomerInvitation,
): DocumentReference =>
  firestore
    .collection(FIRESTORE_COLLECTION.BUSINESSES)
    .doc(invitation.businessId)
    .collection(FIRESTORE_COLLECTION.CUSTOMERS)
    .doc(invitation.customerId);

/**
 * The invitation, when it is not used, not invalidated and not expired;
 * null otherwise. Every reason gives the same null (§3.5).
 */
export const readUsableInvitation = (
  invitationData: NullableUndefined<DocumentData>,
  now: Date,
): NullableRef<UsableCustomerInvitation> => {
  if (
    !invitationData ||
    invitationData.usedAt ||
    invitationData.invalidatedAt
  ) {
    return null;
  }
  const expiresAtMillis = readTimestampMillis(invitationData.expiresAt);
  if (expiresAtMillis === null || expiresAtMillis <= now.getTime()) {
    return null;
  }
  const invitation: UsableCustomerInvitation = {
    businessId: readString(invitationData.businessId),
    businessName: readString(invitationData.businessName),
    businessSlug: readString(invitationData.businessSlug),
    customerId: readString(invitationData.customerId),
    email: readString(invitationData.email),
  };
  return invitation.businessId && invitation.customerId && invitation.email
    ? invitation
    : null;
};

/**
 * The customer can still get an account: it exists, has none yet and was not
 * anonymized (KAN-98).
 */
export const isCustomerLinkable = (
  customerData: NullableUndefined<DocumentData>,
): boolean =>
  Boolean(customerData) && !customerData?.userId && !customerData?.anonymizedAt;

/**
 * Reads the invitation of a token and its customer outside a transaction: for
 * the sign-up page and the check before creating the account.
 */
export const findUsableCustomerInvitation = async (
  firestore: Firestore,
  invitationToken: string,
  now: Date,
): Promise<NullableRef<UsableCustomerInvitation>> => {
  const invitationSnapshot = await customerInvitationReference(
    firestore,
    invitationToken,
  ).get();
  const invitation = readUsableInvitation(invitationSnapshot.data(), now);
  if (!invitation) return null;
  const customerSnapshot = await invitedCustomerReference(
    firestore,
    invitation,
  ).get();
  return isCustomerLinkable(customerSnapshot.data()) ? invitation : null;
};

/**
 * Links the new account to the invited customer record and marks the
 * invitation used, in one transaction. Reads both again first: if another
 * sign-up used the link, or the record changed meanwhile, nothing is linked
 * and false is returned (spec KAN-97 D4).
 */
export const linkInvitedCustomer = async (
  firestore: Firestore,
  invitationToken: string,
  userId: string,
  now: Date,
): Promise<boolean> => {
  const invitationReference = customerInvitationReference(
    firestore,
    invitationToken,
  );
  return firestore.runTransaction(async (transaction) => {
    const invitationSnapshot = await transaction.get(invitationReference);
    const invitation = readUsableInvitation(invitationSnapshot.data(), now);
    if (!invitation) return false;
    const customerReference = invitedCustomerReference(firestore, invitation);
    const customerSnapshot = await transaction.get(customerReference);
    if (!isCustomerLinkable(customerSnapshot.data())) return false;

    // Dates are written as Date, not with FieldValue: the Vercel dispatcher
    // runs this with the firebase-admin copy of the repository root (Q8).
    transaction.update(customerReference, { updatedAt: now, userId });
    transaction.update(invitationReference, {
      usedAt: now,
      usedByUserId: userId,
    });
    return true;
  });
};
