import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CustomerSignUpForm } from "./CustomerSignUpForm";
import { useCustomerSignUpViewModel } from "../hooks/useCustomerSignUpViewModel";

// /<businessSlug>/sign-up (KAN-123, Q4). A successful sign-up goes to
// sign-in, which shows the result (KAN-127).
export const CustomerSignUpPage = (): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const customerSignUpViewModel = useCustomerSignUpViewModel();

  return (
    <div className="flex justify-center px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t("signUp.title")}
          </h1>
          <CardDescription>{t("signUp.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <CustomerSignUpForm
            customerSignUpViewModel={customerSignUpViewModel}
          />
        </CardContent>
      </Card>
    </div>
  );
};
