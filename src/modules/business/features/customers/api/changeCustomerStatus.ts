import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase";
import type {
  ChangeCustomerStatusPayload,
  ChangeCustomerStatusResponse,
} from "../models";

export const changeCustomerStatus = async (
  payload: ChangeCustomerStatusPayload,
): Promise<ChangeCustomerStatusResponse> =>
  await callFunction<ChangeCustomerStatusPayload, ChangeCustomerStatusResponse>(
    FUNCTION_NAME.CHANGE_CUSTOMER_STATUS,
    payload,
  );
