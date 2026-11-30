import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Card,
  CardContent,
  ErrorState,
  PageTemplate,
  Spinner,
} from "@/components/common";
import { ERROR_MESSAGE_KEY, I18N_NAMESPACE } from "@/constants";
import { CustomerForm } from "../components";
import { useCustomerEditViewModel } from "../hooks";

export const CustomerEditPage = (): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const viewModel = useCustomerEditViewModel();
  const {
    detailErrorMessageKey,
    handleRetryDetail,
    hasAccount,
    isAnonymized,
    isDetailError,
    isDetailLoading,
    isNotFound,
    isReadOnly,
  } = viewModel;
  const canShowForm =
    !isDetailLoading && !isDetailError && !isNotFound && !isAnonymized;

  return (
    <PageTemplate
      description={t("business:customers.edit.description")}
      title={t("business:customers.edit.title")}
    >
      <div className="flex flex-col gap-4">
        {isDetailLoading && <Spinner />}

        {isDetailError && (
          <ErrorState
            messageKey={detailErrorMessageKey}
            onRetry={handleRetryDetail}
            retryLabel={t("business:customers.list.retryAction")}
          />
        )}

        {isNotFound && <ErrorState messageKey={ERROR_MESSAGE_KEY.NOT_FOUND} />}

        {isAnonymized && (
          <Alert variant={ALERT_VARIANT.WARNING}>
            {t("business:customers.edit.anonymizedError")}
          </Alert>
        )}

        {canShowForm && isReadOnly && (
          <Alert variant={ALERT_VARIANT.WARNING}>
            {t("business:errors.readOnly")}
          </Alert>
        )}

        {canShowForm && hasAccount && (
          <p className="text-sm text-muted-foreground">
            {t("business:customers.edit.accountNotice")}
          </p>
        )}

        {canShowForm && (
          <Card>
            <CardContent className="pt-6">
              <CustomerForm viewModel={viewModel} />
            </CardContent>
          </Card>
        )}
      </div>
    </PageTemplate>
  );
};
