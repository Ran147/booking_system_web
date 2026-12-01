import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  CursorPagination,
  EmptyState,
  ErrorState,
  Spinner,
} from "@/components/common";
import { I18N_NAMESPACE, VIEW_STATE } from "@/constants";
import { CustomerBookingHistoryTable } from "./CustomerBookingHistoryTable";
import { CustomerMetricsCards } from "./CustomerMetricsCards";
import type { CustomerProfileViewModel } from "../models";

interface CustomerBookingHistoryProps {
  readonly viewModel: CustomerProfileViewModel;
}

/** Metrics and the paginated booking history (AC-KAN-90-01 … 06). */
export const CustomerBookingHistory = ({
  viewModel,
}: CustomerBookingHistoryProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const {
    bookingRows,
    bookingsErrorMessageKey,
    bookingsPageNumber,
    bookingsViewState,
    handleNextBookingsPage,
    handlePreviousBookingsPage,
    handleRetryBookings,
    hasNextBookingsPage,
    hasPreviousBookingsPage,
    lastVisitLabel,
    metrics,
  } = viewModel;

  if (bookingsViewState === VIEW_STATE.LOADING) {
    return <Spinner />;
  }

  if (bookingsViewState === VIEW_STATE.ERROR || !metrics) {
    return (
      <ErrorState
        messageKey={bookingsErrorMessageKey}
        onRetry={handleRetryBookings}
        retryLabel={t("business:customers.list.retryAction")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <CustomerMetricsCards lastVisitLabel={lastVisitLabel} metrics={metrics} />

      <h2 className="text-base font-medium text-foreground">
        {t("business:customers.profile.historyTitle")}
      </h2>

      {bookingsViewState === VIEW_STATE.EMPTY ? (
        <EmptyState message={t("business:customers.profile.noBookings")} />
      ) : (
        <>
          <CustomerBookingHistoryTable rows={bookingRows} />
          <CursorPagination
            hasNextPage={hasNextBookingsPage}
            hasPreviousPage={hasPreviousBookingsPage}
            onNextPageClick={handleNextBookingsPage}
            onPreviousPageClick={handlePreviousBookingsPage}
            pageNumber={bookingsPageNumber}
            totalCount={metrics.totalCount}
          />
        </>
      )}
    </div>
  );
};
