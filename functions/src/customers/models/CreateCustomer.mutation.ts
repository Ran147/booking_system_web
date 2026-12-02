// Contract of the createCustomer callable (KAN-88). The client interfaces in
// src/modules/business/features/customers/models match these field by field.
export interface CreateCustomerPayload {
  readonly businessId: string;
  readonly fullName: string;
  readonly phone: string;
}

export interface CreateCustomerResponse {
  readonly customerId: string;
}
