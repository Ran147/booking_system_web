import { z } from "zod";

// validateCustomerInvitation (KAN-97): the token of the link, nothing else.
export const validateCustomerInvitationPayloadSchema = z.object({
  invitationToken: z.string().trim().min(1),
});
