import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import {
  generatePath,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router";
import { ROUTE_PATH, VIEW_STATE } from "@/constants";
import { BUSINESS_STATUS } from "@/domain";
import { SERVICE_SELECTION_ROUTE } from "@/modules/customer/features/service-selection";
import { useBusinessPublicProfileBySlugQuery } from "@/modules/customer/layout/api/useBusinessPublicProfileBySlugQuery";
import type { CustomerOutletContext } from "@/modules/customer/layout/models";
import type { Nullable } from "@/types";
import { usePublicServiceDetailQuery } from "../api";
import { publicServiceQueryKeys } from "../api/publicServiceQueryKeys";
import type { PublicServiceDetailsViewModel } from "../models/PublicServiceDetailsViewModel.interface";
import { resolveCatalogCurrency } from "../utils/resolveCatalogCurrency";

interface PublicServiceSelection {
  readonly businessId: string;
  readonly businessSlug: string;
  readonly serviceId: string;
}

export const usePublicServiceDetailsViewModel =
  (): PublicServiceDetailsViewModel => {
    const { businessSlug = "" } = useParams<{ businessSlug: string }>();
    const outletContext = useOutletContext<Nullable<CustomerOutletContext>>();
    const profileQuery = useBusinessPublicProfileBySlugQuery(businessSlug, {
      enabled: !outletContext?.businessProfile,
      refetchOnMount: false,
    });
    const businessProfile = outletContext?.businessProfile ?? profileQuery.data;
    const businessId = businessProfile?.id ?? "";
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [selection, setSelection] =
      useState<Nullable<PublicServiceSelection>>(null);
    const isCurrentSelection = Boolean(
      selection &&
      selection.businessId === businessId &&
      selection.businessSlug === businessSlug,
    );
    const selectedServiceId = isCurrentSelection
      ? (selection?.serviceId ?? "")
      : "";
    const detailQuery = usePublicServiceDetailQuery(
      businessId,
      selectedServiceId,
    );
    const onClose = useCallback((): void => setSelection(null), []);
    useEffect(() => {
      if (
        selectedServiceId &&
        detailQuery.isSuccess &&
        !detailQuery.isFetching &&
        detailQuery.data === null
      ) {
        void queryClient.invalidateQueries({
          queryKey: publicServiceQueryKeys.all(businessId),
        });
      }
    }, [
      businessId,
      detailQuery.data,
      detailQuery.isFetching,
      detailQuery.isSuccess,
      queryClient,
      selectedServiceId,
    ]);
    const viewState = !selectedServiceId
      ? VIEW_STATE.READY
      : detailQuery.isError
        ? VIEW_STATE.ERROR
        : detailQuery.isPending || detailQuery.isFetching
          ? VIEW_STATE.LOADING
          : detailQuery.data === null
            ? VIEW_STATE.EMPTY
            : VIEW_STATE.READY;
    return {
      currency: resolveCatalogCurrency(businessProfile?.currency),
      onClose,
      onSelectForBooking:
        businessProfile?.status === BUSINESS_STATUS.ACTIVE
          ? (serviceId: string): void => {
              const route = generatePath(
                `${ROUTE_PATH.CUSTOMER.ROOT}/${ROUTE_PATH.CUSTOMER.BOOK}`,
                { businessSlug },
              );
              void navigate(
                `${route}?${new URLSearchParams({ [SERVICE_SELECTION_ROUTE.SERVICE_ID]: serviceId }).toString()}`,
              );
            }
          : undefined,
      onRetry: (): void => {
        void detailQuery.refetch();
      },
      onServiceClick: (serviceId: string): void => {
        if (businessId) setSelection({ businessId, businessSlug, serviceId });
      },
      service:
        selectedServiceId && viewState === VIEW_STATE.READY
          ? (detailQuery.data ?? null)
          : null,
      viewState,
    };
  };
