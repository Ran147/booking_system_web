import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase";
import type { CreateCustomerPayload, CreateCustomerResponse } from "../models";

export const createCustomer = async (
  payload: CreateCustomerPayload,
): Promise<CreateCustomerResponse> =>
  await callFunction<CreateCustomerPayload, CreateCustomerResponse>(
    FUNCTION_NAME.CREATE_CUSTOMER,
    payload,
  );
