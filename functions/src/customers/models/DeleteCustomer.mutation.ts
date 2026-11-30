// Contract of the deleteCustomer callable (KAN-95). The client interfaces in
// src/modules/business/features/customers/models match these field by field.
export interface DeleteCustomerPayload {
  readonly businessId: string;
  readonly customerId: string;
}

export interface DeleteCustomerResponse {
  readonly customerId: string;
}
