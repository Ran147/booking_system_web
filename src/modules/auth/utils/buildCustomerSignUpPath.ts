import { createSearchParams } from "react-router";
import { ROUTE_PATH, SEARCH_PARAM, STRING } from "@/constants";
import { isReservedBusinessSlug } from "@/domain";
import type { Nullable } from "@/types";

// The customer sign-up of the business whose page sent the visitor to
// sign-in (KAN-127). Only a business page has a customer sign-up: any other
// redirect, or none, returns null and sign-in keeps its plans link.
export const buildCustomerSignUpPath = (
  safeRedirectPath: Nullable<string>,
): Nullable<string> => {
  if (!safeRedirectPath) return null;

  const [businessSlug = STRING.EMPTY] = new URL(
    safeRedirectPath,
    window.location.origin,
  ).pathname
    .split(STRING.SLASH)
    .filter(Boolean);
  if (!businessSlug || isReservedBusinessSlug(businessSlug)) return null;

  return `/${businessSlug}/${ROUTE_PATH.CUSTOMER.SIGN_UP}?${createSearchParams({
    [SEARCH_PARAM.REDIRECT_TO]: safeRedirectPath,
  }).toString()}`;
};
