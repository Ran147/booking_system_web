import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  BUTTON_VARIANT,
  CursorPagination,
  EmptyState,
  ErrorState,
  Spinner,
} from "@/components/common";
import {
  I18N_NAMESPACE,
  VIEW_STATE,
  type ErrorMessageKey,
  type ViewState,
} from "@/constants";
import { CustomerListTable } from "./CustomerListTable";
import type { CustomerListItem } from "../models";

interface CustomerListContentProps {
  readonly errorMessageKey: ErrorMessageKey;
  readonly hasActiveFilters: boolean;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
  readonly items: readonly CustomerListItem[];
  readonly onClearFilters: () => void;
  readonly onNextPageClick: () => void;
  readonly onPreviousPageClick: () => void;
  readonly onRetry: () => void;
  readonly pageNumber: number;
  readonly totalCount: number;
  readonly viewState: ViewState;
}

export const CustomerListContent = ({
  errorMessageKey,
  hasActiveFilters,
  hasNextPage,
  hasPreviousPage,
  items,
  onClearFilters,
  onNextPageClick,
  onPreviousPageClick,
  onRetry,
  pageNumber,
  totalCount,
  viewState,
}: CustomerListContentProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);

  if (viewState === VIEW_STATE.LOADING) {
    return <Spinner />;
  }

  if (viewState === VIEW_STATE.ERROR) {
    return (
      <ErrorState
        messageKey={errorMessageKey}
        onRetry={onRetry}
        retryLabel={t("business:customers.list.retryAction")}
      />
    );
  }

  if (viewState === VIEW_STATE.EMPTY) {
    return (
      <div className="flex flex-col items-center gap-3">
        <EmptyState
          message={
            hasActiveFilters
              ? t("business:customers.list.noResults")
              : t("business:customers.list.empty")
          }
        />
        {hasActiveFilters && (
          <Button
            onClick={onClearFilters}
            type="button"
            variant={BUTTON_VARIANT.OUTLINE}
          >
            {t("business:customers.list.clearFiltersAction")}
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      <CustomerListTable items={items} />
      <CursorPagination
        hasNextPage={hasNextPage}
        hasPreviousPage={hasPreviousPage}
        onNextPageClick={onNextPageClick}
        onPreviousPageClick={onPreviousPageClick}
        pageNumber={pageNumber}
        totalCount={totalCount}
      />
    </>
  );
};
