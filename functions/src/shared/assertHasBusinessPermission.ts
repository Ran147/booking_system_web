import { HttpsError } from "firebase-functions/v2/https";
import type { CollaboratorPermission } from "./constants/CollaboratorPermission.constants.js";
import { COLLABORATOR_STATUS } from "./constants/CollaboratorStatus.constants.js";
import { FIRESTORE_COLLECTION } from "./constants/FirestoreCollection.constants.js";
import { USER_ROLE } from "./constants/UserRole.constants.js";
import { firestore } from "./firebaseAdmin.js";
import type { NullableUndefined } from "./types/Nullable.js";

interface CallerAuth {
  readonly token?: Record<string, unknown>;
  readonly uid?: string;
}

/**
 * The owner of the business, or one of its active collaborators with the
 * given permission (Q1, KAN-86). The same check as `firestore.rules`
 * (`ownsBusiness` / `collaboratorCan`) and as `hasCollaboratorPermission` of
 * the Vercel dispatcher, for the onCall wrappers that run in the emulator.
 */
export const assertHasBusinessPermission = async (
  auth: NullableUndefined<CallerAuth>,
  businessId: string,
  permission: CollaboratorPermission,
): Promise<void> => {
  if (!auth) {
    throw new HttpsError("unauthenticated", "Unauthenticated request");
  }

  const role = auth.token?.role;
  const callerBusinessId = auth.token?.businessId ?? auth.token?.business_id;

  if (callerBusinessId !== businessId) {
    throw new HttpsError(
      "permission-denied",
      "Caller is not part of this business",
    );
  }

  if (role === USER_ROLE.SUBSCRIBER || role === USER_ROLE.BUSINESS_OWNER) {
    return;
  }

  if (
    role === USER_ROLE.COLLABORATOR &&
    typeof auth.token?.collaboratorId === "string"
  ) {
    const collaboratorSnapshot = await firestore
      .collection(FIRESTORE_COLLECTION.BUSINESSES)
      .doc(businessId)
      .collection(FIRESTORE_COLLECTION.COLLABORATORS)
      .doc(auth.token.collaboratorId)
      .get();

    const collaboratorData = collaboratorSnapshot.data();
    if (
      collaboratorData?.status === COLLABORATOR_STATUS.ACTIVE &&
      Array.isArray(collaboratorData?.permissions) &&
      collaboratorData.permissions.includes(permission)
    ) {
      return;
    }
  }

  throw new HttpsError(
    "permission-denied",
    "Caller does not have this permission in the business",
  );
};
