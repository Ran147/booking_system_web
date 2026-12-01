import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Button,
  BUTTON_VARIANT,
  Modal,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { CustomerDeleteViewModel } from "../models";

interface CustomerDeleteDialogProps {
  readonly viewModel: CustomerDeleteViewModel;
}

/** Confirms deleting a customer (AC-KAN-95-01, AC-KAN-95-06). */
export const CustomerDeleteDialog = ({
  viewModel,
}: CustomerDeleteDialogProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const { handleClose, handleConfirm, isDeleting, isOpen, serverErrorKey } =
    viewModel;

  return (
    <Modal
      isOpen={isOpen}
      title={t("business:customers.delete.title")}
      onClose={handleClose}
    >
      <div className="flex flex-col gap-4">
        {serverErrorKey && (
          <Alert variant={ALERT_VARIANT.DESTRUCTIVE}>
            {t(serverErrorKey as never)}
          </Alert>
        )}

        <p className="text-sm text-muted-foreground">
          {t("business:customers.delete.description")}
        </p>

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-3">
          <Button
            disabled={isDeleting}
            onClick={handleClose}
            type="button"
            variant={BUTTON_VARIANT.OUTLINE}
          >
            {t("common:actions.cancel")}
          </Button>
          <Button
            isLoading={isDeleting}
            onClick={handleConfirm}
            type="button"
            variant={BUTTON_VARIANT.DESTRUCTIVE}
          >
            {t("business:customers.delete.confirmAction")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
