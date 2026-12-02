import { useEffect, useRef } from "react";
import { useOutletContext, useParams } from "react-router";
import { VIEW_STATE } from "@/constants";
import { useCursorPagination } from "@/hooks";
import { useBusinessPublicProfileBySlugQuery } from "@/modules/customer/layout/api/useBusinessPublicProfileBySlugQuery";
import type { CustomerOutletContext } from "@/modules/customer/layout/models";
import type { Nullable, NullableRef } from "@/types";
import { usePublicServicePageQuery } from "../api";
import { PUBLIC_SERVICE_CATALOG } from "../constants/PublicServiceCatalog.constants";
import type { PublicServiceCatalogViewModel } from "../models";
import { resolveCatalogCurrency } from "../utils/resolveCatalogCurrency";

export const usePublicServiceCatalogViewModel =
  (): PublicServiceCatalogViewModel => {
    const { businessSlug = "" } = useParams<{ businessSlug: string }>();
    const outletContext = useOutletContext<Nullable<CustomerOutletContext>>();
    const profileQuery = useBusinessPublicProfileBySlugQuery(businessSlug, {
      enabled: !outletContext?.businessProfile,
      refetchOnMount: false,
    });
    const businessProfile = outletContext?.businessProfile ?? profileQuery.data;
    const catalogHeadingReference =
      useRef<NullableRef<HTMLHeadingElement>>(null);
    const catalogResultsReference = useRef<NullableRef<HTMLDivElement>>(null);
    const shouldScrollCatalog = useRef(false);
    const preparePageChange = (): void => {
      const results = catalogResultsReference.current;
      if (results)
        results.style.minHeight = `${results.getBoundingClientRect().height}px`;
      shouldScrollCatalog.current = true;
    };
    const pagination = useCursorPagination([businessProfile?.id]);
    const serviceQuery = usePublicServicePageQuery(
      businessProfile?.id ?? "",
      pagination.currentCursor,
      PUBLIC_SERVICE_CATALOG.PAGE_SIZE,
    );
    const isCurrentBusiness =
      Boolean(businessProfile?.id) && !serviceQuery.isPlaceholderData;
    const canPaginate =
      isCurrentBusiness && serviceQuery.isSuccess && !serviceQuery.isFetching;
    const services = isCurrentBusiness ? (serviceQuery.data?.items ?? []) : [];
    const totalCount = isCurrentBusiness
      ? (serviceQuery.data?.totalCount ?? 0)
      : 0;

    const viewState =
      (!outletContext?.businessProfile && profileQuery.isError) ||
      serviceQuery.isError
        ? VIEW_STATE.ERROR
        : (!outletContext?.businessProfile && profileQuery.isPending) ||
            serviceQuery.isPlaceholderData ||
            (Boolean(businessProfile?.id) && serviceQuery.isPending)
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
      currency: resolveCatalogCurrency(businessProfile?.currency ?? null),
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
        if (!outletContext?.businessProfile && profileQuery.isError) {
          void profileQuery.refetch();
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
