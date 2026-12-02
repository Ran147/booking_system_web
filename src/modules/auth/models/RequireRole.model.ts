import type { ReactNode } from "react";
import type { UserRole } from "@/domain";

/** Shared role guard contract for routes and explicitly composed private content. */
export interface RequireRoleProps {
  /** Server-issued roles allowed to see the protected content. */
  readonly allowedRoles: readonly UserRole[];
  /** Optional content; route guards continue rendering Outlet when omitted. */
  readonly children?: ReactNode;
}
