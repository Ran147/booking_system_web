import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Button,
  BUTTON_VARIANT,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";

interface CustomerDuplicatePhoneAlertProps {
  readonly onOpenCustomer: () => void;
}

/** The phone already belongs to a customer of the business (AC-KAN-88-06). */
export const CustomerDuplicatePhoneAlert = ({
  onOpenCustomer,
}: CustomerDuplicatePhoneAlertProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);

  return (
    <Alert variant={ALERT_VARIANT.DESTRUCTIVE}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>{t("business:customers.create.duplicatePhoneError")}</span>
        <Button
          onClick={onOpenCustomer}
          type="button"
          variant={BUTTON_VARIANT.OUTLINE}
        >
          {t("business:customers.create.openExistingAction")}
        </Button>
      </div>
    </Alert>
  );
};
