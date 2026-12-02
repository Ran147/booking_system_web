import type { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";

// Contract of the changeCustomerStatus callable (KAN-93). The client
// interfaces in src/modules/business/features/customers/models match these
// field by field. KAN-94 (unblock) adds `active` to `status`.
export interface ChangeCustomerStatusPayload {
  readonly businessId: string;
  readonly customerId: string;
  readonly note: string;
  readonly status: typeof CUSTOMER_STATUS.BLOCKED;
}

export interface ChangeCustomerStatusResponse {
  readonly customerId: string;
  readonly status: typeof CUSTOMER_STATUS.BLOCKED;
}
