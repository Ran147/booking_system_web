import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ALERT_VARIANT,
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  TextareaField,
} from "@/components/common";
import { I18N_NAMESPACE, type ValidationMessageKey } from "@/constants";
import { CUSTOMER_NOTE_FORM, CUSTOMER_NOTE_RULE } from "../constants";
import type { CustomerNotesViewModel } from "../models";

interface CustomerNoteFormProps {
  readonly viewModel: CustomerNotesViewModel;
}

/** Writes a new internal note (AC-KAN-92-01, 03, 04, 05). */
export const CustomerNoteForm = ({
  viewModel,
}: CustomerNoteFormProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const { t: tValidation } = useTranslation(I18N_NAMESPACE.VALIDATION);
  const { form, handleSubmit, isReadOnly, isSubmitting, serverErrorKey } =
    viewModel;

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3" noValidate onSubmit={handleSubmit}>
        {isReadOnly && (
          <Alert variant={ALERT_VARIANT.WARNING}>
            {t("business:errors.readOnly")}
          </Alert>
        )}

        {serverErrorKey && (
          <Alert variant={ALERT_VARIANT.DESTRUCTIVE}>
            {t(serverErrorKey as never)}
          </Alert>
        )}

        <FormField
          control={form.control}
          name="text"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormControl>
                <TextareaField
                  disabled={isReadOnly || isSubmitting}
                  error={
                    fieldState.error?.message
                      ? tValidation(
                          fieldState.error.message as ValidationMessageKey,
                        )
                      : undefined
                  }
                  label={t("business:customers.notes.textLabel")}
                  maxLength={CUSTOMER_NOTE_RULE.MAX_LENGTH}
                  rows={CUSTOMER_NOTE_FORM.TEXT_ROWS}
                  showCharacterCount
                  {...field}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex justify-end">
          <Button disabled={isReadOnly} isLoading={isSubmitting} type="submit">
            {t("business:customers.notes.saveAction")}
          </Button>
        </div>
      </form>
    </Form>
  );
};
