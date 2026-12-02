import { FirebaseError } from "firebase/app";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DEFAULT_LANGUAGE,
  FIREBASE_ERROR_CODE,
  I18N_NAMESPACE,
  PAGINATION,
  STRING,
  VIEW_STATE,
} from "@/constants";
import { BUSINESS_STATUS } from "@/domain";
import { useCursorPagination } from "@/hooks";
import { SESSION_STATUS, useSession } from "@/modules/auth";
import {
  fetchBookableService,
  useBookableCatalogQuery,
  useBookableServiceQuery,
} from "../api";
import { fetchIsBusinessBookable } from "../api/fetchIsBusinessBookable";
import { SERVICE_SELECTION_ERROR } from "../constants";
import type {
  ServiceSelectionStepProps,
  ServiceSelectionViewModel,
} from "../models";
import { formatSelectionPrice } from "../utils/formatSelectionPrice";

export const useServiceSelectionViewModel = ({
  businessId,
  businessStatus,
  currency,
  initialSelection,
  initialCursors,
  onCursorStackChange,
  initialServiceId = STRING.EMPTY,
  onSelectionChange,
  onSelectionValidated,
}: ServiceSelectionStepProps): ServiceSelectionViewModel => {
  const { i18n, t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const session = useSession();
  const userId =
    session.status === SESSION_STATUS.SIGNED_IN ? session.userId : STRING.EMPTY;
  const [selectedServiceId, setSelectedServiceId] = useState(
    initialSelection
      ? initialSelection.businessId === businessId &&
        initialSelection.userId === userId
        ? initialSelection.serviceId
        : STRING.EMPTY
      : initialServiceId,
  );
  const [selectionError, setSelectionError] =
    useState<ServiceSelectionViewModel["selectionError"]>(null);
  const [isValidatingSelection, setIsValidatingSelection] = useState(false);
  const isMounted = useRef(false);
  const isValidationPending = useRef(false);
  useEffect(() => {
    isMounted.current = true;
    return (): void => {
      isMounted.current = false;
    };
  }, []);
  const isBusinessUnavailable =
    !businessId ||
    businessStatus !== BUSINESS_STATUS.ACTIVE ||
    selectionError === SERVICE_SELECTION_ERROR.BUSINESS_UNAVAILABLE;
  const pagination = useCursorPagination([businessId], initialCursors);
  const serviceQuery = useBookableCatalogQuery(
    isBusinessUnavailable ? STRING.EMPTY : businessId,
    pagination.currentCursor,
    PAGINATION.DEFAULT_PAGE_SIZE,
  );
  const services = serviceQuery.data?.items ?? [];
  const totalCount = serviceQuery.data?.totalCount ?? 0;
  const isReady =
    serviceQuery.isSuccess &&
    !serviceQuery.isError &&
    !serviceQuery.isFetching &&
    !serviceQuery.isPlaceholderData &&
    !isBusinessUnavailable;

  const selectedOffPage = Boolean(
    selectedServiceId &&
    !services.some((service) => service.id === selectedServiceId),
  );
  const selectedQuery = useBookableServiceQuery(
    businessId,
    userId,
    selectedServiceId,
    isReady && selectedOffPage,
  );
  const offPageError =
    selectedOffPage && selectedQuery.isError
      ? SERVICE_SELECTION_ERROR.NETWORK
      : selectedOffPage &&
          selectedQuery.isSuccess &&
          (!selectedQuery.data || selectedQuery.data.id !== selectedServiceId)
        ? SERVICE_SELECTION_ERROR.UNAVAILABLE
        : null;

  const clearSelection = (): void => {
    setSelectedServiceId(STRING.EMPTY);
    onSelectionChange?.(null);
  };
  const rejectService = (): void => {
    clearSelection();
    setSelectionError(SERVICE_SELECTION_ERROR.UNAVAILABLE);
    void serviceQuery.refetch();
  };
  const handleContinue = async (): Promise<void> => {
    if (!isReady || isValidationPending.current) return;
    if (!selectedServiceId) {
      setSelectionError(SERVICE_SELECTION_ERROR.REQUIRED);
      return;
    }
    isValidationPending.current = true;
    setIsValidatingSelection(true);
    setSelectionError(null);
    try {
      const isBookable = await fetchIsBusinessBookable(businessId);
      if (!isMounted.current) return;
      if (!isBookable) {
        clearSelection();
        setSelectionError(SERVICE_SELECTION_ERROR.BUSINESS_UNAVAILABLE);
        return;
      }
      const activeService = await fetchBookableService(
        businessId,
        selectedServiceId,
      );
      if (!isMounted.current) return;
      if (!activeService || activeService.id !== selectedServiceId) {
        rejectService();
        return;
      }
      onCursorStackChange?.(pagination.cursorStack ?? []);
      onSelectionValidated(activeService.id);
    } catch (error) {
      if (!isMounted.current) return;
      if (
        error instanceof FirebaseError &&
        error.code === FIREBASE_ERROR_CODE.PERMISSION_DENIED
      ) {
        rejectService();
      } else {
        setSelectionError(SERVICE_SELECTION_ERROR.NETWORK);
      }
    } finally {
      isValidationPending.current = false;
      if (isMounted.current) setIsValidatingSelection(false);
    }
  };

  return {
    canShowContinueAction: isReady && services.length > 0,
    handleContinue,
    handleNextPage: (): void => {
      if (isReady && !isValidatingSelection && serviceQuery.data?.nextCursor) {
        onCursorStackChange?.([
          ...(pagination.cursorStack ?? []),
          serviceQuery.data.nextCursor,
        ]);
        pagination.goToNextPage(serviceQuery.data.nextCursor);
      }
    },
    handlePreviousPage: (): void => {
      if (isReady && !isValidatingSelection) {
        onCursorStackChange?.((pagination.cursorStack ?? []).slice(0, -1));
        pagination.goToPreviousPage();
      }
    },
    handleRetry: (): void => {
      void serviceQuery.refetch();
    },
    handleSelectService: (serviceId: string): void => {
      if (
        !isReady ||
        isValidatingSelection ||
        !services.some((service) => service.id === serviceId)
      )
        return;
      onCursorStackChange?.(pagination.cursorStack ?? []);
      setSelectedServiceId(serviceId);
      setSelectionError(null);
      if (serviceId !== selectedServiceId)
        onSelectionChange?.({ businessId, serviceId, userId });
    },
    hasNextPage:
      isReady &&
      !isValidatingSelection &&
      Boolean(serviceQuery.data?.nextCursor),
    hasPreviousPage:
      isReady && !isValidatingSelection && pagination.hasPreviousPage,
    isBusinessUnavailable,
    isSelectionDisabled: !isReady || isValidatingSelection,
    isValidatingSelection,
    pageNumber: pagination.pageNumber,
    selectedServiceId,
    selectedServiceMessage:
      selectedOffPage && selectedQuery.data?.id === selectedServiceId
        ? t("serviceSelection.selectedService", {
            name: selectedQuery.data.name,
          })
        : null,
    selectionError: selectionError ?? offPageError,
    serviceOptions: services.map((service) => ({
      description: t("serviceSelection.optionDescription", {
        price: formatSelectionPrice(
          service.priceInCents,
          currency,
          i18n.resolvedLanguage ?? DEFAULT_LANGUAGE,
          t("serviceSelection.priceUnavailable"),
        ),
        duration: t("serviceSelection.duration", {
          count: service.durationMinutes,
        }),
      }),
      label: service.name,
      value: service.id,
    })),
    totalCount,
    viewState: serviceQuery.isError
      ? VIEW_STATE.ERROR
      : serviceQuery.isPending && !isBusinessUnavailable
        ? VIEW_STATE.LOADING
        : services.length === 0 && !serviceQuery.data?.nextCursor
          ? VIEW_STATE.EMPTY
          : VIEW_STATE.READY,
  };
};
