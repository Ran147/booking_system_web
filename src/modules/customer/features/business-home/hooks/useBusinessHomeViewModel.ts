import { useEffect, useRef } from "react";
import { useParams } from "react-router";
import { VIEW_STATE } from "@/constants";
import { useCursorPagination } from "@/hooks";
import { useBusinessPublicProfileBySlugQuery } from "@/modules/customer/layout/api/useBusinessPublicProfileBySlugQuery";
import type { NullableRef } from "@/types";
import { usePublicServicePageQuery } from "../api";
import { PUBLIC_SERVICE_CATALOG } from "../constants/PublicServiceCatalog.constants";
import type { BusinessHomeViewModel } from "../models";
import { resolveCatalogCurrency } from "../utils/resolveCatalogCurrency";

export const useBusinessHomeViewModel = (): BusinessHomeViewModel => {
  const { businessSlug = "" } = useParams<{ businessSlug: string }>();
  const businessQuery = useBusinessPublicProfileBySlugQuery(businessSlug, {
    refetchOnMount: false,
  });
  const catalogHeadingReference = useRef<NullableRef<HTMLHeadingElement>>(null);
  const catalogResultsReference = useRef<NullableRef<HTMLDivElement>>(null);
  const shouldScrollCatalog = useRef(false);
  const preparePageChange = (): void => {
    const results = catalogResultsReference.current;
    if (results)
      results.style.minHeight = `${results.getBoundingClientRect().height}px`;
    shouldScrollCatalog.current = true;
  };
  const pagination = useCursorPagination([businessQuery.data?.id]);
  const serviceQuery = usePublicServicePageQuery(
    businessQuery.data?.id ?? "",
    pagination.currentCursor,
    PUBLIC_SERVICE_CATALOG.PAGE_SIZE,
  );
  const isCurrentBusiness =
    Boolean(businessQuery.data?.id) && !serviceQuery.isPlaceholderData;
  const canPaginate =
    isCurrentBusiness && serviceQuery.isSuccess && !serviceQuery.isFetching;
  const services = isCurrentBusiness ? (serviceQuery.data?.items ?? []) : [];
  const totalCount = isCurrentBusiness
    ? (serviceQuery.data?.totalCount ?? 0)
    : 0;

  const viewState =
    businessQuery.isError || serviceQuery.isError
      ? VIEW_STATE.ERROR
      : businessQuery.isPending ||
          serviceQuery.isPlaceholderData ||
          (Boolean(businessQuery.data?.id) && serviceQuery.isPending)
        ? VIEW_STATE.LOADING
        : services.length === 0
          ? VIEW_STATE.EMPTY
          : VIEW_STATE.READY;

  useEffect(() => {
    if (!shouldScrollCatalog.current || !canPaginate) return;
    shouldScrollCatalog.current = false;
    const results = catalogResultsReference.current;
    if (results) results.style.minHeight = "";
    const heading = catalogHeadingReference.current;
    heading?.scrollIntoView?.({
      behavior: window.matchMedia(PUBLIC_SERVICE_CATALOG.REDUCED_MOTION_QUERY)
        .matches
        ? PUBLIC_SERVICE_CATALOG.SCROLL_INSTANT
        : PUBLIC_SERVICE_CATALOG.SCROLL_SMOOTH,
      block: PUBLIC_SERVICE_CATALOG.SCROLL_BLOCK,
    });
    heading?.focus({ preventScroll: true });
  }, [canPaginate, pagination.pageNumber]);
  return {
    catalogHeadingReference,
    catalogResultsReference,
    currency: resolveCatalogCurrency(businessQuery.data?.currency ?? null),
    handleNextPage: (): void => {
      if (canPaginate && serviceQuery.data?.nextCursor) {
        preparePageChange();
        pagination.goToNextPage(serviceQuery.data.nextCursor);
      }
    },
    handlePreviousPage: (): void => {
      if (canPaginate && pagination.hasPreviousPage) {
        preparePageChange();
        pagination.goToPreviousPage();
      }
    },
    handleRetry: (): void => {
      if (businessQuery.isError) {
        void businessQuery.refetch();
      } else {
        void serviceQuery.refetch();
      }
    },
    hasNextPage: canPaginate && Boolean(serviceQuery.data?.nextCursor),
    hasPreviousPage: canPaginate && pagination.hasPreviousPage,
    pageNumber: pagination.pageNumber,
    services,
    totalCount,
    viewState,
  };
};
