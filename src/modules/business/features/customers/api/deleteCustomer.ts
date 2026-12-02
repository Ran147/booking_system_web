import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase";
import type { DeleteCustomerPayload, DeleteCustomerResponse } from "../models";

export const deleteCustomer = async (
  payload: DeleteCustomerPayload,
): Promise<DeleteCustomerResponse> =>
  await callFunction<DeleteCustomerPayload, DeleteCustomerResponse>(
    FUNCTION_NAME.DELETE_CUSTOMER,
    payload,
  );
