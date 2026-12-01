import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase";
import type {
  ValidateCustomerInvitationPayload,
  ValidateCustomerInvitationResponse,
} from "../models/CompleteCustomerSignUp.mutation";

export const validateCustomerInvitation = (
  payload: ValidateCustomerInvitationPayload,
): Promise<ValidateCustomerInvitationResponse> =>
  callFunction<
    ValidateCustomerInvitationPayload,
    ValidateCustomerInvitationResponse
  >(FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION, payload);
