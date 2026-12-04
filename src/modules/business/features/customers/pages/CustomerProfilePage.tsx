import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  BUTTON_VARIANT,
  ErrorState,
  PageTemplate,
  Spinner,
} from "@/components/common";
import { ERROR_MESSAGE_KEY, I18N_NAMESPACE } from "@/constants";
import {
  CustomerBookingHistory,
  CustomerDeleteAction,
  CustomerNotes,
  CustomerProfileActions,
  CustomerProfileDetails,
  CustomerStatusHistory,
} from "../components";
import { useCustomerProfileViewModel } from "../hooks";

export const CustomerProfilePage = (): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const viewModel = useCustomerProfileViewModel();
  const {
    canEdit,
    customer,
    detailErrorMessageKey,
    handleBackClick,
    handleEditClick,
    handleRetryDetail,
    isDetailError,
    isDetailLoading,
    isNotFound,
    isReadOnly,
  } = viewModel;

  const actions = (
    <div className="flex flex-wrap gap-2">
      {canEdit && (
        <Button disabled={isReadOnly} onClick={handleEditClick} type="button">
          {t("business:customers.edit.action")}
        </Button>
      )}
      {customer && <CustomerProfileActions customer={customer} />}
      {customer && <CustomerDeleteAction customer={customer} />}
      <Button
        onClick={handleBackClick}
        type="button"
        variant={BUTTON_VARIANT.OUTLINE}
      >
        {t("business:customers.profile.backAction")}
      </Button>
    </div>
  );

  return (
    <PageTemplate
      actions={actions}
      title={t("business:customers.profile.title")}
    >
      <div className="flex flex-col gap-6">
        {isDetailLoading && <Spinner />}

        {isDetailError && (
          <ErrorState
            messageKey={detailErrorMessageKey}
            onRetry={handleRetryDetail}
            retryLabel={t("business:customers.list.retryAction")}
          />
        )}

        {isNotFound && <ErrorState messageKey={ERROR_MESSAGE_KEY.NOT_FOUND} />}

        {customer && (
          <>
            <CustomerProfileDetails customer={customer} />
            <CustomerNotes customerId={customer.id} />
            <CustomerStatusHistory customer={customer} />
            <CustomerBookingHistory viewModel={viewModel} />
          </>
        )}
      </div>
    </PageTemplate>
  );
};
