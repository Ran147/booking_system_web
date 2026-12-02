import { CallableFailure } from "./CallableFailure.js";
import { USER_ROLE } from "./constants/UserRole.constants.js";
import type { CallableCaller } from "./models/CallableHandler.model.js";
import type { Nullable } from "./types/Nullable.js";

const SUPER_ADMIN_AUTH_ERROR = Object.freeze({
  FORBIDDEN: "Caller does not have super_admin role",
  UNAUTHENTICATED: "Authentication is required to access admin dashboard data",
} as const);

export const assertSuperAdminCaller = (
  caller: Nullable<CallableCaller>,
): CallableCaller => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      SUPER_ADMIN_AUTH_ERROR.UNAUTHENTICATED,
    );
  }

  if (caller.role !== USER_ROLE.SUPER_ADMIN) {
    throw new CallableFailure(
      "permission-denied",
      SUPER_ADMIN_AUTH_ERROR.FORBIDDEN,
    );
  }

  return caller;
};
