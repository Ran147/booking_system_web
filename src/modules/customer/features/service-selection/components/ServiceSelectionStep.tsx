import type { ReactElement } from "react";
import { USER_ROLE } from "@/domain";
import { RequireRole, SESSION_STATUS, useSession } from "@/modules/auth";
import { ServiceSelectionContent } from "./ServiceSelectionContent";
import type { ServiceSelectionStepProps } from "../models";

/** Guard the reusable step even before the containing booking route exists. */
export const ServiceSelectionStep = (
  properties: ServiceSelectionStepProps,
): ReactElement => {
  const session = useSession();
  const scopeKey = JSON.stringify([
    properties.businessId,
    properties.businessStatus,
    session.status === SESSION_STATUS.SIGNED_IN ? session.userId : null,
  ]);

  return (
    <RequireRole allowedRoles={[USER_ROLE.CLIENT, USER_ROLE.CUSTOMER]}>
      <ServiceSelectionContent key={scopeKey} {...properties} />
    </RequireRole>
  );
};
