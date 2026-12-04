import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Button, BUTTON_VARIANT } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CUSTOMER_STATUS } from "@/domain";
import { CustomerStatusDialog } from "./CustomerStatusDialog";
import { useCustomerStatusChangeViewModel } from "../hooks";
import type { CustomerDetail } from "../models";

interface CustomerProfileActionsProps {
  readonly customer: CustomerDetail;
}

/**
 * Actions on a customer from their profile: "Block" for an `active` customer
 * (AC-KAN-93-01) and "Unblock" for a `blocked` one (AC-KAN-94-01), disabled
 * while the business is read-only (AC-KAN-93-04, AC-KAN-94-03).
 */
export const CustomerProfileActions = ({
  customer,
}: CustomerProfileActionsProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const statusChangeViewModel = useCustomerStatusChangeViewModel(customer);
  const { handleOpen, isReadOnly, targetStatus, text } = statusChangeViewModel;

  return (
    <>
      <Button
        disabled={isReadOnly}
        onClick={handleOpen}
        type="button"
        variant={
          targetStatus === CUSTOMER_STATUS.BLOCKED
            ? BUTTON_VARIANT.DESTRUCTIVE
            : BUTTON_VARIANT.OUTLINE
        }
      >
        {t(text.ACTION)}
      </Button>
      <CustomerStatusDialog viewModel={statusChangeViewModel} />
    </>
  );
};
