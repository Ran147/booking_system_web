import type { Nullable } from "../../shared/types/Nullable.js";

// Contract of the updateCustomer callable (KAN-91). The client interfaces in
// src/modules/business/features/customers/models match these field by field.
export interface UpdateCustomerPayload {
  readonly businessId: string;
  readonly customerId: string;
  readonly email: Nullable<string>;
  readonly fullName: string;
  readonly phone: string;
}

export interface UpdateCustomerResponse {
  readonly customerId: string;
}
