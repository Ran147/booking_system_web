import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import {
  APP_TIME_ZONE,
  CURRENCY_CODE,
  PAGINATION,
  ROUTE_PATH,
  STRING,
} from "@/constants";
import { useCursorPagination } from "@/hooks";
import { useCurrentBusiness } from "@/modules/auth";
import { useBusinessGateQuery } from "@/modules/business/layout/api";
import { mapFirebaseError } from "@/services/firebase";
import { formatDateTime, formatPrice, resolveViewState } from "@/utils";
import {
  useCustomerBookingsQuery,
  useCustomerDetailQuery,
  useCustomerMetricsQuery,
} from "../api";
import { CUSTOMER_PROFILE_ROUTE_PARAM } from "../constants";
import type { CustomerProfileViewModel } from "../models";

/**
 * ViewModel del perfil del cliente (KAN-90). El cliente sale de la ruta y el
 * negocio siempre de la sesion; el historial y las metricas se piden solo
 * cuando el cliente existe en este negocio.
 * @returns {CustomerProfileViewModel}
 */
export const useCustomerProfileViewModel = (): CustomerProfileViewModel => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const routeParameters = useParams();
  const customerId =
    routeParameters[CUSTOMER_PROFILE_ROUTE_PARAM.CUSTOMER_ID] ?? STRING.EMPTY;
  const { businessId } = useCurrentBusiness();

  const detailQuery = useCustomerDetailQuery(businessId, customerId);
  const customer = detailQuery.data ?? null;
  const isCustomerFound = customer !== null;

  const pagination = useCursorPagination([businessId, customerId]);
  const bookingsQuery = useCustomerBookingsQuery(
    {
      businessId,
      customerId,
      pageCursor: pagination.currentCursor,
      pageSize: PAGINATION.DEFAULT_PAGE_SIZE,
    },
    isCustomerFound,
  );
  const metricsQuery = useCustomerMetricsQuery(
    businessId,
    customerId,
    isCustomerFound,
  );

  // Dates in the business time zone (AC-KAN-90-01); the business has no
  // currency field yet, so prices use CRC like the schedule (spec KAN-90 D4).
  const timeZone =
    useBusinessGateQuery(businessId).data?.timeZone ?? APP_TIME_ZONE.COSTA_RICA;
  const language = i18n.language;

  const bookingItems = bookingsQuery.data?.items ?? [];
  const lastVisitAt = metricsQuery.data?.lastVisitAt ?? null;
  const bookingsError = bookingsQuery.error ?? metricsQuery.error;

  return {
    bookingRows: bookingItems.map((booking) => ({
      formattedDate: formatDateTime(booking.startsAt, timeZone, language),
      formattedPrice: formatPrice(
        booking.priceInCents,
        CURRENCY_CODE.CRC,
        language,
      ),
      id: booking.id,
      serviceName: booking.serviceName,
      status: booking.status,
    })),
    bookingsErrorMessageKey: mapFirebaseError(bookingsError).messageKey,
    bookingsPageNumber: pagination.pageNumber,
    bookingsViewState: resolveViewState(
      {
        isError: bookingsQuery.isError || metricsQuery.isError,
        isPending: bookingsQuery.isPending || metricsQuery.isPending,
      },
      bookingItems.length,
    ),
    customer,
    detailErrorMessageKey: mapFirebaseError(detailQuery.error).messageKey,
    handleBackClick: (): void => {
      void navigate(
        `${ROUTE_PATH.BUSINESS.ROOT}/${ROUTE_PATH.BUSINESS.CUSTOMERS}`,
      );
    },
    handleNextBookingsPage: (): void => {
      if (bookingsQuery.data?.nextCursor) {
        pagination.goToNextPage(bookingsQuery.data.nextCursor);
      }
    },
    handlePreviousBookingsPage: pagination.goToPreviousPage,
    handleRetryBookings: (): void => {
      void bookingsQuery.refetch();
      void metricsQuery.refetch();
    },
    handleRetryDetail: (): void => {
      void detailQuery.refetch();
    },
    hasNextBookingsPage: Boolean(bookingsQuery.data?.nextCursor),
    hasPreviousBookingsPage: pagination.hasPreviousPage,
    isDetailError: detailQuery.isError,
    isDetailLoading: detailQuery.isPending,
    isNotFound: detailQuery.isSuccess && !isCustomerFound,
    lastVisitLabel: lastVisitAt
      ? formatDateTime(lastVisitAt, timeZone, language)
      : null,
    metrics: metricsQuery.data ?? null,
  };
};
