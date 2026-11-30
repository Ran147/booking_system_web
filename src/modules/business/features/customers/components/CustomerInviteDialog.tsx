import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Button, BUTTON_VARIANT, Modal } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { CustomerDetail, CustomerInviteViewModel } from "../models";

interface CustomerInviteDialogProps {
  readonly customer: CustomerDetail;
  readonly viewModel: CustomerInviteViewModel;
}

/** Confirms sending the sign-up invitation (AC-KAN-97-01). */
export const CustomerInviteDialog = ({
  customer,
  viewModel,
}: CustomerInviteDialogProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const { handleClose, handleConfirm, isInviting, isOpen } = viewModel;

  return (
    <Modal
      isOpen={isOpen}
      title={t("business:customers.invite.title")}
      onClose={handleClose}
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          {t("business:customers.invite.description", {
            email: customer.email,
          })}
        </p>

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-3">
          <Button
            disabled={isInviting}
            onClick={handleClose}
            type="button"
            variant={BUTTON_VARIANT.OUTLINE}
          >
            {t("common:actions.cancel")}
          </Button>
          <Button isLoading={isInviting} onClick={handleConfirm} type="button">
            {t("business:customers.invite.confirmAction")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
