import type { ReactElement } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  InputField,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { CustomerFormValues } from "../models";

interface CustomerFormFieldsProps {
  readonly form: UseFormReturn<CustomerFormValues>;
  readonly isDisabled: boolean;
  readonly showEmail: boolean;
}

export const CustomerFormFields = ({
  form,
  isDisabled,
  showEmail,
}: CustomerFormFieldsProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField
        control={form.control}
        name="fullName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              {t("business:customers.create.fullNameLabel")}
            </FormLabel>
            <FormControl>
              <InputField
                {...field}
                disabled={isDisabled}
                placeholder={t("business:customers.create.fullNamePlaceholder")}
                type="text"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="phone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t("business:customers.create.phoneLabel")}</FormLabel>
            <FormControl>
              <InputField
                {...field}
                disabled={isDisabled}
                placeholder={t("business:customers.create.phonePlaceholder")}
                type="tel"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {showEmail && (
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("business:customers.edit.emailLabel")}</FormLabel>
              <FormControl>
                <InputField
                  {...field}
                  disabled={isDisabled}
                  placeholder={t("business:customers.edit.emailPlaceholder")}
                  type="email"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </div>
  );
};
