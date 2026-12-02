import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TabItem } from "@/components/common";
import {
  ERROR_MESSAGE_KEY,
  FIREBASE_ERROR_CODE,
  I18N_NAMESPACE,
  PAGINATION,
  ROUTE_PATH,
  TONE,
  VIEW_STATE,
  type ErrorMessageKey,
  type ViewState,
} from "@/constants";
import type { Nullable } from "@/types";
import { formatPrice } from "@/utils";
import { useSubscriptionAlertsQuery } from "../api/useSubscriptionAlertsQuery";
import {
  SUBSCRIPTION_ALERT_CONFIG,
  SUBSCRIPTION_ALERT_FILTER,
  SUBSCRIPTION_ALERT_KIND,
  type SubscriptionAlertFilter,
} from "../constants/SubscriptionAlerts.constants";
import type {
  FormattedSubscriptionAlertItem,
  UseSubscriptionAlertsViewModelReturn,
} from "../models";

const FALLBACK_TIME_ZONE = "UTC";

const formatBusinessLocalDate = (
  isoDate: string,
  timeZone: string,
  language: string,
): string => {
  const parsedDate = new Date(isoDate);
  if (Number.isNaN(parsedDate.getTime())) {
    return isoDate;
  }
  try {
    return new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeZone,
    }).format(parsedDate);
  } catch {
    return new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeZone: FALLBACK_TIME_ZONE,
    }).format(parsedDate);
  }
};

const resolveAlertsErrorKey = (error: unknown): ErrorMessageKey => {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error.code === FIREBASE_ERROR_CODE.FUNCTIONS_PERMISSION_DENIED ||
      error.code === FIREBASE_ERROR_CODE.PERMISSION_DENIED)
  ) {
    return ERROR_MESSAGE_KEY.PERMISSION_DENIED;
  }
  return ERROR_MESSAGE_KEY.NETWORK;
};

const isSubscriptionAlertFilter = (
  value: string,
): value is SubscriptionAlertFilter =>
  value === SUBSCRIPTION_ALERT_FILTER.ALL ||
  value === SUBSCRIPTION_ALERT_FILTER.PAST_DUE ||
  value === SUBSCRIPTION_ALERT_FILTER.EXPIRING_SOON;

export const useSubscriptionAlertsViewModel =
  (): UseSubscriptionAlertsViewModelReturn => {
    const { i18n, t } = useTranslation(I18N_NAMESPACE.ADMIN);
    const [selectedFilter, setSelectedFilter] =
      useState<SubscriptionAlertFilter>(SUBSCRIPTION_ALERT_FILTER.ALL);
    const [isExpanded, setIsExpanded] = useState(false);
    const [offset, setOffset] = useState(0);

    const pageSize = isExpanded
      ? PAGINATION.DEFAULT_PAGE_SIZE
      : SUBSCRIPTION_ALERT_CONFIG.PREVIEW_PAGE_SIZE;

    const alertsQuery = useSubscriptionAlertsQuery({
      offset,
      pageSize,
      urgencyFilter: selectedFilter,
      windowDays: SUBSCRIPTION_ALERT_CONFIG.DEFAULT_WINDOW_DAYS,
    });

    const language = i18n.language;
    const alertsPage = alertsQuery.data ?? null;

    const viewState: ViewState = useMemo(() => {
      if (alertsQuery.isPending) {
        return VIEW_STATE.LOADING;
      }
      if (alertsQuery.isError || !alertsPage) {
        return VIEW_STATE.ERROR;
      }
      if (alertsPage.items.length === 0) {
        return VIEW_STATE.EMPTY;
      }
      return VIEW_STATE.READY;
    }, [alertsPage, alertsQuery.isError, alertsQuery.isPending]);

    const errorMessageKey = useMemo(
      () => resolveAlertsErrorKey(alertsQuery.error),
      [alertsQuery.error],
    );

    const handleFilterChange = useCallback((tabId: string): void => {
      if (isSubscriptionAlertFilter(tabId)) {
        setSelectedFilter(tabId);
        setOffset(0);
      }
    }, []);

    const handleExpandAll = useCallback((): void => {
      setIsExpanded(true);
      setOffset(0);
    }, []);

    const handleCollapsePreview = useCallback((): void => {
      setIsExpanded(false);
      setOffset(0);
    }, []);

    const handleNextPage = useCallback((): void => {
      if (alertsPage?.hasMore && typeof alertsPage.nextOffset === "number") {
        setIsExpanded(true);
        setOffset(alertsPage.nextOffset);
      }
    }, [alertsPage]);

    const handlePreviousPage = useCallback((): void => {
      setOffset((currentOffset) => Math.max(0, currentOffset - pageSize));
    }, [pageSize]);

    const handleRetry = useCallback((): void => {
      void alertsQuery.refetch();
    }, [alertsQuery]);

    const filterTabs: readonly TabItem[] = useMemo(
      () => [
        {
          id: SUBSCRIPTION_ALERT_FILTER.ALL,
          label: t("dashboard.alerts.filters.all", {
            count:
              (alertsPage?.pastDueCount ?? 0) +
              (alertsPage?.expiringSoonCount ?? 0),
          }),
        },
        {
          id: SUBSCRIPTION_ALERT_FILTER.PAST_DUE,
          label: t("dashboard.alerts.filters.pastDue", {
            count: alertsPage?.pastDueCount ?? 0,
          }),
        },
        {
          id: SUBSCRIPTION_ALERT_FILTER.EXPIRING_SOON,
          label: t("dashboard.alerts.filters.expiringSoon", {
            count: alertsPage?.expiringSoonCount ?? 0,
          }),
        },
      ],
      [alertsPage?.expiringSoonCount, alertsPage?.pastDueCount, t],
    );

    const alerts: readonly FormattedSubscriptionAlertItem[] = useMemo(() => {
      if (!alertsPage) {
        return [];
      }

      return alertsPage.items.map((alert) => {
        const isPastDue = alert.alertKind === SUBSCRIPTION_ALERT_KIND.PAST_DUE;
        const formattedEndDate: Nullable<string> =
          !isPastDue && alert.currentPeriodEndsAt
            ? formatBusinessLocalDate(
                alert.currentPeriodEndsAt,
                alert.timeZone,
                language,
              )
            : null;

        const daysRemainingLabel: Nullable<string> =
          !isPastDue && alert.daysRemaining !== null
            ? alert.daysRemaining === 0
              ? t("dashboard.alerts.expiresToday")
              : t("dashboard.alerts.daysRemaining", {
                  count: alert.daysRemaining,
                })
            : null;

        return {
          alertKind: alert.alertKind,
          businessId: alert.businessId,
          businessName: alert.businessName,
          daysRemainingLabel,
          formattedEndDate,
          formattedRevenueAtRisk: formatPrice(
            alert.monthlyRevenueAtRiskInCents,
            alertsPage.currency,
            language,
          ),
          planName: alert.planName,
          profilePath: `${ROUTE_PATH.ADMIN.ROOT}/${ROUTE_PATH.ADMIN.BUSINESSES}/${alert.businessId}`,
          statusBadgeLabel: isPastDue
            ? t("dashboard.alerts.pastDue")
            : t("dashboard.alerts.expiringSoon"),
          statusBadgeTone: isPastDue ? TONE.DANGER : TONE.WARNING,
        };
      });
    }, [alertsPage, language, t]);

    const totalCount = alertsPage?.totalCount ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const currentPageNumber = Math.floor(offset / pageSize) + 1;

    const formattedRevenueAtRisk: Nullable<string> = useMemo(() => {
      if (!alertsPage || alertsPage.revenueAtRiskInCents <= 0) {
        return null;
      }
      return formatPrice(
        alertsPage.revenueAtRiskInCents,
        alertsPage.currency,
        language,
      );
    }, [alertsPage, language]);

    return {
      alerts,
      currentPageNumber,
      errorMessageKey,
      expiringSoonCount: alertsPage?.expiringSoonCount ?? 0,
      filterTabs,
      formattedRevenueAtRisk,
      handleCollapsePreview,
      handleExpandAll,
      handleFilterChange,
      handleNextPage,
      handlePreviousPage,
      handleRetry,
      hasNextPage: Boolean(alertsPage?.hasMore),
      hasPreviousPage: offset > 0,
      isExpanded,
      isFetching: alertsQuery.isFetching,
      pastDueCount: alertsPage?.pastDueCount ?? 0,
      selectedFilter,
      showExpandAction:
        !isExpanded && totalCount > SUBSCRIPTION_ALERT_CONFIG.PREVIEW_PAGE_SIZE,
      totalCount,
      totalPages,
      viewState,
    };
  };
