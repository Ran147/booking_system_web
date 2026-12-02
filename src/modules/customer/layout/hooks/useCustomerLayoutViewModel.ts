import { useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { VIEW_STATE } from "@/constants";
import { BUSINESS_STATUS } from "@/domain";
import { resolveViewState } from "@/utils";
import { useBusinessPublicProfileBySlugQuery } from "../api/useBusinessPublicProfileBySlugQuery";
import { CUSTOMER_BUSINESS_PATH } from "../constants/CustomerBusiness.constants";
import type { CustomerLayoutViewModel } from "../models";

/** Resolves and exposes the business shared by customer portal chrome. */
export const useCustomerLayoutViewModel = (): CustomerLayoutViewModel => {
  const { businessSlug = "" } = useParams<{ businessSlug: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const normalizedBusinessSlug = businessSlug.toLowerCase();
  const businessQuery = useBusinessPublicProfileBySlugQuery(
    normalizedBusinessSlug,
  );

  useEffect(() => {
    if (!businessSlug || businessSlug === normalizedBusinessSlug) return;

    const normalizedPath = location.pathname.replace(
      CUSTOMER_BUSINESS_PATH.SLUG_PREFIX_PATTERN,
      `/${encodeURIComponent(normalizedBusinessSlug)}`,
    );
    void navigate(`${normalizedPath}${location.search}${location.hash}`, {
      replace: true,
    });
  }, [businessSlug, location, navigate, normalizedBusinessSlug]);

  return {
    businessProfile: businessQuery.data ?? null,
    isBusinessUnavailable:
      businessQuery.data?.status === BUSINESS_STATUS.INACTIVE ||
      businessQuery.data?.status === BUSINESS_STATUS.SUSPENDED,
    retry: (): void => {
      void businessQuery.refetch();
    },
    viewState: normalizedBusinessSlug
      ? resolveViewState(businessQuery, businessQuery.data ? 1 : 0)
      : VIEW_STATE.EMPTY,
  };
};
