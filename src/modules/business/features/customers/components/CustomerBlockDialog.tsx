import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Button,
  BUTTON_VARIANT,
  Form,
  FormControl,
  FormField,
  FormItem,
  Modal,
  TextareaField,
} from "@/components/common";
import { I18N_NAMESPACE, type ValidationMessageKey } from "@/constants";
import { CUSTOMER_BLOCK_DIALOG, CUSTOMER_STATUS_NOTE_RULE } from "../constants";
import type { CustomerBlockViewModel } from "../models";

interface CustomerBlockDialogProps {
  readonly viewModel: CustomerBlockViewModel;
}

/** Confirms a block with a mandatory internal reason (AC-KAN-93-01, 03). */
export const CustomerBlockDialog = ({
  viewModel,
}: CustomerBlockDialogProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const { t: tValidation } = useTranslation(I18N_NAMESPACE.VALIDATION);
  const {
    form,
    handleClose,
    handleSubmit,
    isOpen,
    isSubmitting,
    serverErrorKey,
  } = viewModel;

  return (
    <Modal
      isOpen={isOpen}
      title={t("business:customers.block.title")}
      onClose={handleClose}
    >
      <Form {...form}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={handleSubmit}
        >
          {serverErrorKey && (
            <Alert variant={ALERT_VARIANT.DESTRUCTIVE}>
              {t(serverErrorKey as never)}
            </Alert>
          )}

          <p className="text-sm text-muted-foreground">
            {t("business:customers.block.description")}
          </p>

          <FormField
            control={form.control}
            name="note"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormControl>
                  <TextareaField
                    disabled={isSubmitting}
                    error={
                      fieldState.error?.message
                        ? tValidation(
                            fieldState.error.message as ValidationMessageKey,
                          )
                        : undefined
                    }
                    label={t("business:customers.block.noteLabel")}
                    maxLength={CUSTOMER_STATUS_NOTE_RULE.MAX_LENGTH}
                    required
                    rows={CUSTOMER_BLOCK_DIALOG.NOTE_ROWS}
                    showCharacterCount
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-3">
            <Button
              disabled={isSubmitting}
              onClick={handleClose}
              type="button"
              variant={BUTTON_VARIANT.OUTLINE}
            >
              {t("common:actions.cancel")}
            </Button>
            <Button
              isLoading={isSubmitting}
              type="submit"
              variant={BUTTON_VARIANT.DESTRUCTIVE}
            >
              {t("business:customers.block.confirmAction")}
            </Button>
          </div>
        </form>
      </Form>
    </Modal>
  );
};
