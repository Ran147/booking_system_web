export const SERVICE_SELECTION_ERROR = Object.freeze({
  BUSINESS_UNAVAILABLE: "businessUnavailable",
  NETWORK: "network",
  REQUIRED: "required",
  UNAVAILABLE: "unavailable",
});

export type ServiceSelectionError =
  (typeof SERVICE_SELECTION_ERROR)[keyof typeof SERVICE_SELECTION_ERROR];

export const SERVICE_SELECTION_ROUTE = Object.freeze({
  CONTINUATION_STATE: "serviceSelectionReturn",
  NAVIGATION_POP: "POP",
  SERVICE_ID: "serviceId",
});
