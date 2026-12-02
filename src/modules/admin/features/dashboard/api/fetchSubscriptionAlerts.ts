import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase/callFunction";
import type {
  GetSubscriptionAlertsPayload,
  SubscriptionAlertsPage,
} from "../models";
import { parseSubscriptionAlertsResponse } from "./SubscriptionAlertsResponse.schema";

export const fetchSubscriptionAlerts = async (
  payload: GetSubscriptionAlertsPayload,
): Promise<SubscriptionAlertsPage> => {
  const rawResponse = await callFunction<GetSubscriptionAlertsPayload, unknown>(
    FUNCTION_NAME.GET_SUBSCRIPTION_ALERTS,
    payload,
  );
  return parseSubscriptionAlertsResponse(rawResponse);
};
