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
import { CUSTOMER_STATUS } from "@/domain";
import {
  CUSTOMER_STATUS_DIALOG,
  CUSTOMER_STATUS_NOTE_RULE,
} from "../constants";
import type { CustomerStatusChangeViewModel } from "../models";

interface CustomerStatusDialogProps {
  readonly viewModel: CustomerStatusChangeViewModel;
}

/**
 * Confirms a block (AC-KAN-93-01, 03) or an unblock (AC-KAN-94-01, 02) with a
 * mandatory internal note. Only the texts and the confirm style change.
 */
export const CustomerStatusDialog = ({
  viewModel,
}: CustomerStatusDialogProps): ReactElement => {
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
    targetStatus,
    text,
  } = viewModel;

  return (
    <Modal isOpen={isOpen} title={t(text.TITLE)} onClose={handleClose}>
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

          <p className="text-sm text-muted-foreground">{t(text.DESCRIPTION)}</p>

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
                    label={t(text.NOTE_LABEL)}
                    maxLength={CUSTOMER_STATUS_NOTE_RULE.MAX_LENGTH}
                    required
                    rows={CUSTOMER_STATUS_DIALOG.NOTE_ROWS}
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
              variant={
                targetStatus === CUSTOMER_STATUS.BLOCKED
                  ? BUTTON_VARIANT.DESTRUCTIVE
                  : BUTTON_VARIANT.DEFAULT
              }
            >
              {t(text.CONFIRM_ACTION)}
            </Button>
          </div>
        </form>
      </Form>
    </Modal>
  );
};
