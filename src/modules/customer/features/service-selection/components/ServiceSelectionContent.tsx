import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  CursorPagination,
  EmptyState,
  ErrorState,
  PageTemplate,
  RadioGroup,
  ViewStateSwitch,
} from "@/components/common";
import { ERROR_MESSAGE_KEY, I18N_NAMESPACE, VIEW_STATE } from "@/constants";
import { SERVICE_SELECTION_ERROR } from "../constants";
import { useServiceSelectionViewModel } from "../hooks/useServiceSelectionViewModel";
import type { ServiceSelectionStepProps } from "../models";

export const ServiceSelectionContent = (
  properties: ServiceSelectionStepProps,
): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const viewModel = useServiceSelectionViewModel(properties);
  const selectionErrorMessage = viewModel.selectionError
    ? viewModel.selectionError === SERVICE_SELECTION_ERROR.NETWORK
      ? t("serviceSelection.errors.network")
      : t(`serviceSelection.errors.${viewModel.selectionError}`)
    : undefined;

  if (viewModel.isBusinessUnavailable) {
    return (
      <PageTemplate title={t("serviceSelection.title")}>
        <EmptyState
          message={t("serviceSelection.errors.businessUnavailable")}
        />
      </PageTemplate>
    );
  }

  return (
    <PageTemplate
      description={t("serviceSelection.description")}
      title={t("serviceSelection.title")}
    >
      {viewModel.viewState === VIEW_STATE.ERROR ? (
        <div className="flex flex-col items-center gap-4">
          <ErrorState messageKey={ERROR_MESSAGE_KEY.NETWORK} />
          <Button onClick={viewModel.handleRetry} variant="outline">
            {t("serviceSelection.retryAction")}
          </Button>
        </div>
      ) : (
        <ViewStateSwitch
          emptyMessage={t("serviceSelection.list.empty")}
          viewState={viewModel.viewState}
        >
          <RadioGroup
            disabled={viewModel.isSelectionDisabled}
            label={t("serviceSelection.list.label")}
            onValueChange={viewModel.handleSelectService}
            options={viewModel.serviceOptions}
            value={viewModel.selectedServiceId}
          />
        </ViewStateSwitch>
      )}
      {viewModel.totalCount > 0 || viewModel.hasPreviousPage ? (
        <CursorPagination
          hasNextPage={viewModel.hasNextPage}
          hasPreviousPage={viewModel.hasPreviousPage}
          onNextPageClick={viewModel.handleNextPage}
          onPreviousPageClick={viewModel.handlePreviousPage}
          pageNumber={viewModel.pageNumber}
          totalCount={viewModel.totalCount}
        />
      ) : null}
      {viewModel.selectedServiceMessage ? (
        <p role="status" className="text-sm font-medium">
          {viewModel.selectedServiceMessage}
        </p>
      ) : null}
      {selectionErrorMessage ? (
        <p className="text-sm text-destructive" role="alert">
          {selectionErrorMessage}
        </p>
      ) : null}
      {viewModel.canShowContinueAction ? (
        <Button
          disabled={viewModel.isSelectionDisabled}
          onClick={() => void viewModel.handleContinue()}
        >
          {t("serviceSelection.continueAction")}
        </Button>
      ) : null}
    </PageTemplate>
  );
};
