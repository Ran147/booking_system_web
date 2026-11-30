// Contract of the inviteCustomer callable (KAN-97). The client interfaces in
// src/modules/business/features/customers/models match these field by field.
export interface InviteCustomerPayload {
  readonly businessId: string;
  readonly customerId: string;
}

/**
 * @property invitedAt - When the invitation was sent, as an ISO 8601 string.
 */
export interface InviteCustomerResponse {
  readonly customerId: string;
  readonly invitedAt: string;
}

/**
 * What the invitation email needs (KAN-97; Q11).
 * @property businessName - Name of the business that invites.
 * @property businessSlug - Slug of the business: the link opens its sign-up.
 * @property email - Address of the customer.
 * @property fullName - Name of the customer.
 * @property invitationToken - One-time token of the link (never stored as is).
 * @property language - Language of the business owner (es | en), AS-10.
 */
export interface CustomerInvitationEmail {
  readonly businessName: string;
  readonly businessSlug: string;
  readonly email: string;
  readonly fullName: string;
  readonly invitationToken: string;
  readonly language: string;
}

/** Sends the invitation email; resolves false instead of throwing. */
export type SendCustomerInvitationEmail = (
  invitation: CustomerInvitationEmail,
) => Promise<boolean>;
