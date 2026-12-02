import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase";
import type { UpdateCustomerPayload, UpdateCustomerResponse } from "../models";

export const updateCustomer = async (
  payload: UpdateCustomerPayload,
): Promise<UpdateCustomerResponse> =>
  await callFunction<UpdateCustomerPayload, UpdateCustomerResponse>(
    FUNCTION_NAME.UPDATE_CUSTOMER,
    payload,
  );
