import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Button,
  BUTTON_VARIANT,
  Form,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CustomerDuplicatePhoneAlert } from "./CustomerDuplicatePhoneAlert";
import { CustomerFormFields } from "./CustomerFormFields";
import type { CustomerFormViewModel } from "../models";

interface CustomerFormProps {
  readonly viewModel: CustomerFormViewModel;
}

export const CustomerForm = ({
  viewModel,
}: CustomerFormProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const {
    form,
    handleCancel,
    handleOpenDuplicateCustomer,
    handleSubmit,
    hasDuplicatePhone,
    isReadOnly,
    isSubmitting,
    serverErrorKey,
  } = viewModel;

  return (
    <Form {...form}>
      <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit}>
        {serverErrorKey && (
          <Alert variant={ALERT_VARIANT.DESTRUCTIVE}>
            {t(serverErrorKey as never)}
          </Alert>
        )}

        {hasDuplicatePhone && (
          <CustomerDuplicatePhoneAlert
            onOpenCustomer={handleOpenDuplicateCustomer}
          />
        )}

        <CustomerFormFields
          form={form}
          isDisabled={isReadOnly || isSubmitting}
        />

        <div className="flex flex-wrap justify-end gap-3">
          <Button
            disabled={isSubmitting}
            onClick={handleCancel}
            type="button"
            variant={BUTTON_VARIANT.OUTLINE}
          >
            {t("common:actions.cancel")}
          </Button>
          <Button disabled={isReadOnly} isLoading={isSubmitting} type="submit">
            {isSubmitting
              ? t("business:customers.create.submittingLabel")
              : t("business:customers.create.submitAction")}
          </Button>
        </div>
      </form>
    </Form>
  );
};
