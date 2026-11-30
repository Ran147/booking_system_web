import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase";
import type { InviteCustomerPayload, InviteCustomerResponse } from "../models";

export const inviteCustomer = async (
  payload: InviteCustomerPayload,
): Promise<InviteCustomerResponse> =>
  await callFunction<InviteCustomerPayload, InviteCustomerResponse>(
    FUNCTION_NAME.INVITE_CUSTOMER,
    payload,
  );
