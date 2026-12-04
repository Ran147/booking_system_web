import type { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";

type ChangeableCustomerStatus =
  typeof CUSTOMER_STATUS.ACTIVE | typeof CUSTOMER_STATUS.BLOCKED;

// Contract of the changeCustomerStatus callable (KAN-93). The client
// interfaces in src/modules/business/features/customers/models match these
// field by field: `blocked` blocks (KAN-93), `active` unblocks (KAN-94).
export interface ChangeCustomerStatusPayload {
  readonly businessId: string;
  readonly customerId: string;
  readonly note: string;
  readonly status: ChangeableCustomerStatus;
}

export interface ChangeCustomerStatusResponse {
  readonly customerId: string;
  readonly status: ChangeableCustomerStatus;
}
