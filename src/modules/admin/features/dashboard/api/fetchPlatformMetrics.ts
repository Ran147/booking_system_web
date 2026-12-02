import { FUNCTION_NAME } from "@/constants";
import { callFunction } from "@/services/firebase/callFunction";
import type { GetPlatformMetricsPayload, PlatformMetrics } from "../models";
import { parsePlatformMetricsResponse } from "./PlatformMetricsResponse.schema";

export const fetchPlatformMetrics = async (): Promise<PlatformMetrics> => {
  const rawResponse = await callFunction<GetPlatformMetricsPayload, unknown>(
    FUNCTION_NAME.GET_PLATFORM_METRICS,
    {},
  );
  return parsePlatformMetricsResponse(rawResponse);
};
