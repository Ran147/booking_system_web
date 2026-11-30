import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Card,
  CardContent,
  PageTemplate,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CustomerForm } from "../components";
import { useCustomerFormViewModel } from "../hooks";

export const CustomerFormPage = (): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const viewModel = useCustomerFormViewModel();

  return (
    <PageTemplate
      description={t("business:customers.create.description")}
      title={t("business:customers.create.title")}
    >
      <div className="flex flex-col gap-4">
        {viewModel.isReadOnly && (
          <Alert variant={ALERT_VARIANT.WARNING}>
            {t("business:errors.readOnly")}
          </Alert>
        )}

        <Card>
          <CardContent className="pt-6">
            <CustomerForm viewModel={viewModel} />
          </CardContent>
        </Card>
      </div>
    </PageTemplate>
  );
};
