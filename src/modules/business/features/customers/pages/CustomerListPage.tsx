import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Button,
  PageTemplate,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CustomerListContent, CustomerListToolbar } from "../components";
import { useCustomerListViewModel } from "../hooks";

export const CustomerListPage = (): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const {
    errorMessageKey,
    filters,
    handleClearFilters,
    handleCreateClick,
    handleNextPageClick,
    handlePreviousPageClick,
    handleRetry,
    handleSearchChange,
    handleStatusFilterChange,
    hasActiveFilters,
    hasNextPage,
    hasPreviousPage,
    isReadOnly,
    items,
    pageNumber,
    totalCount,
    viewState,
  } = useCustomerListViewModel();

  // Disabled, not hidden, while the business is read-only (AC-KAN-89-06).
  const actions = (
    <Button disabled={isReadOnly} onClick={handleCreateClick} type="button">
      {t("business:customers.list.createAction")}
    </Button>
  );

  return (
    <PageTemplate
      actions={actions}
      description={t("business:customers.list.description")}
      title={t("business:customers.list.title")}
    >
      <div className="flex flex-col gap-4">
        {isReadOnly && (
          <Alert variant={ALERT_VARIANT.WARNING}>
            {t("business:errors.readOnly")}
          </Alert>
        )}

        <CustomerListToolbar
          filters={filters}
          onSearchChange={handleSearchChange}
          onStatusFilterChange={handleStatusFilterChange}
        />

        <CustomerListContent
          errorMessageKey={errorMessageKey}
          hasActiveFilters={hasActiveFilters}
          hasNextPage={hasNextPage}
          hasPreviousPage={hasPreviousPage}
          items={items}
          onClearFilters={handleClearFilters}
          onNextPageClick={handleNextPageClick}
          onPreviousPageClick={handlePreviousPageClick}
          onRetry={handleRetry}
          pageNumber={pageNumber}
          totalCount={totalCount}
          viewState={viewState}
        />
      </div>
    </PageTemplate>
  );
};
