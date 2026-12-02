import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Button, BUTTON_VARIANT } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CustomerDeleteDialog } from "./CustomerDeleteDialog";
import { useCustomerDeleteViewModel } from "../hooks";
import type { CustomerDetail } from "../models";

interface CustomerDeleteActionProps {
  readonly customer: CustomerDetail;
}

/**
 * "Eliminar" on the profile. It shows even when the customer has bookings:
 * the server decides and its error explains what to do instead (spec D4).
 * Disabled while the business is read-only (AC-KAN-95-03).
 */
export const CustomerDeleteAction = ({
  customer,
}: CustomerDeleteActionProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);
  const deleteViewModel = useCustomerDeleteViewModel(customer);

  return (
    <>
      <Button
        disabled={deleteViewModel.isReadOnly}
        onClick={deleteViewModel.handleOpen}
        type="button"
        variant={BUTTON_VARIANT.OUTLINE}
      >
        {t("business:customers.delete.action")}
      </Button>
      <CustomerDeleteDialog viewModel={deleteViewModel} />
    </>
  );
};
