// Contract of the validateCustomerInvitation callable (KAN-97). The client
// interfaces in src/modules/customer/features/customer-sign-up/models match
// these field by field.
export interface ValidateCustomerInvitationPayload {
  readonly invitationToken: string;
}

/**
 * What the sign-up page shows for a valid invitation (spec KAN-97 §3.5).
 * @property businessName - Name of the business that invites.
 * @property businessSlug - Slug of that business: the link is valid only there.
 * @property email - Address the invitation was sent to; the account uses it.
 */
export interface ValidateCustomerInvitationResponse {
  readonly businessName: string;
  readonly businessSlug: string;
  readonly email: string;
}
