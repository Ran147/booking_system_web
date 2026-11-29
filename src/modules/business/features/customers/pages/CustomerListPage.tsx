import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ALERT_VARIANT, PageTemplate } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CustomerListContent, CustomerListToolbar } from "../components";
import { useCustomerListViewModel } from "../hooks";

export const CustomerListPage = (): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const {
    errorMessageKey,
    filters,
    handleClearFilters,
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

  return (
    <PageTemplate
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
