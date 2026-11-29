import { useSearchParams } from "react-router";
import { PAGINATION, SEARCH_PARAM, STRING } from "@/constants";
import { CUSTOMER_STATUS, type CustomerStatus } from "@/domain";
import { useCursorPagination } from "@/hooks";
import { useCurrentBusiness } from "@/modules/auth";
import { useBusinessGateQuery } from "@/modules/business/layout/api";
import { mapFirebaseError } from "@/services/firebase";
import { resolveViewState } from "@/utils";
import { useCustomerListQuery } from "../api";
import {
  CUSTOMER_ALL_STATUS_FILTER,
  CUSTOMER_READ_ONLY_BUSINESS_STATUSES,
} from "../constants";
import type { CustomerListFilters, CustomerListViewModel } from "../models";

const parseStatusFilter = (rawValue: string): CustomerStatus | "" =>
  rawValue === CUSTOMER_STATUS.ACTIVE || rawValue === CUSTOMER_STATUS.BLOCKED
    ? rawValue
    : CUSTOMER_ALL_STATUS_FILTER;

/**
 * ViewModel del listado de clientes del negocio (KAN-89). La busqueda y el
 * filtro viven en la URL; el negocio sale siempre de la sesion.
 * @returns {CustomerListViewModel}
 */
export const useCustomerListViewModel = (): CustomerListViewModel => {
  const [searchParameters, setSearchParameters] = useSearchParams();
  const { businessId } = useCurrentBusiness();

  const filters: CustomerListFilters = {
    searchTerm: searchParameters.get(SEARCH_PARAM.SEARCH) ?? STRING.EMPTY,
    status: parseStatusFilter(
      searchParameters.get(SEARCH_PARAM.STATUS) ?? STRING.EMPTY,
    ),
  };

  const pagination = useCursorPagination([
    businessId,
    filters.searchTerm,
    filters.status,
  ]);

  const listQuery = useCustomerListQuery({
    businessId,
    filters,
    pageCursor: pagination.currentCursor,
    pageSize: PAGINATION.DEFAULT_PAGE_SIZE,
  });
  const businessQuery = useBusinessGateQuery(businessId);

  const businessStatus = businessQuery.data?.status;
  const isReadOnly = CUSTOMER_READ_ONLY_BUSINESS_STATUSES.some(
    (readOnlyStatus) => readOnlyStatus === businessStatus,
  );

  const updateUrlParams = (nextSearch: string, nextStatus: string): void => {
    const nextParams = new URLSearchParams(searchParameters);
    if (nextSearch.trim()) {
      nextParams.set(SEARCH_PARAM.SEARCH, nextSearch);
    } else {
      nextParams.delete(SEARCH_PARAM.SEARCH);
    }
    if (nextStatus) {
      nextParams.set(SEARCH_PARAM.STATUS, nextStatus);
    } else {
      nextParams.delete(SEARCH_PARAM.STATUS);
    }
    setSearchParameters(nextParams, { replace: true });
  };

  const items = listQuery.data?.items ?? [];

  return {
    errorMessageKey: mapFirebaseError(listQuery.error).messageKey,
    filters,
    handleClearFilters: (): void => {
      updateUrlParams(STRING.EMPTY, CUSTOMER_ALL_STATUS_FILTER);
    },
    handleNextPageClick: (): void => {
      if (listQuery.data?.nextCursor) {
        pagination.goToNextPage(listQuery.data.nextCursor);
      }
    },
    handlePreviousPageClick: pagination.goToPreviousPage,
    handleRetry: (): void => {
      void listQuery.refetch();
    },
    handleSearchChange: (searchTerm: string): void => {
      updateUrlParams(searchTerm, filters.status);
    },
    handleStatusFilterChange: (status: CustomerStatus | ""): void => {
      updateUrlParams(filters.searchTerm, status);
    },
    hasActiveFilters: Boolean(filters.searchTerm.trim() || filters.status),
    hasNextPage: Boolean(listQuery.data?.nextCursor),
    hasPreviousPage: pagination.hasPreviousPage,
    isReadOnly,
    items,
    pageNumber: pagination.pageNumber,
    totalCount: listQuery.data?.totalCount ?? 0,
    viewState: resolveViewState(listQuery, items.length),
  };
};
