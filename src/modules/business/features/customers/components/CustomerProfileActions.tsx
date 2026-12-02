import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Button, BUTTON_VARIANT } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { Nullable } from "@/types";
import { CustomerBlockDialog } from "./CustomerBlockDialog";
import { useCustomerBlockViewModel } from "../hooks";
import type { CustomerDetail } from "../models";

interface CustomerProfileActionsProps {
  readonly customer: CustomerDetail;
}

/**
 * Actions on a customer from their profile. "Block" shows only for an
 * `active` customer and is disabled while the business is read-only
 * (AC-KAN-93-01, AC-KAN-93-04).
 */
export const CustomerProfileActions = ({
  customer,
}: CustomerProfileActionsProps): Nullable<ReactElement> => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const blockViewModel = useCustomerBlockViewModel(customer);

  if (!blockViewModel.canBlock) {
    return null;
  }

  return (
    <>
      <Button
        disabled={blockViewModel.isReadOnly}
        onClick={blockViewModel.handleOpen}
        type="button"
        variant={BUTTON_VARIANT.DESTRUCTIVE}
      >
        {t("business:customers.block.action")}
      </Button>
      <CustomerBlockDialog viewModel={blockViewModel} />
    </>
  );
};
