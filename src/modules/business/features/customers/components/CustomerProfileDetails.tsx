import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  BADGE_VARIANT,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatusBadge,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CUSTOMER_STATUS_TONE } from "@/domain";
import { CustomerInviteAction } from "./CustomerInviteAction";
import type { CustomerDetail } from "../models";

interface CustomerProfileDetailsProps {
  readonly customer: CustomerDetail;
}

/**
 * Basic data, status and whether the customer has an account (AC-KAN-90-01),
 * with the invitation to create one when it has none (KAN-97).
 */
export const CustomerProfileDetails = ({
  customer,
}: CustomerProfileDetailsProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const missingValue = t("business:customers.list.missingValue");

  const profileFields = [
    {
      label: t("business:customers.profile.phoneLabel"),
      value: customer.phone ?? missingValue,
    },
    {
      label: t("business:customers.profile.emailLabel"),
      value: customer.email ?? missingValue,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{customer.fullName ?? missingValue}</CardTitle>
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone={CUSTOMER_STATUS_TONE[customer.status]}>
              {t(`common:customerStatus.${customer.status}`)}
            </StatusBadge>
            <Badge variant={BADGE_VARIANT.SECONDARY}>
              {customer.hasAccount
                ? t("business:customers.profile.hasAccount")
                : t("business:customers.profile.noAccount")}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        {profileFields.map((field) => (
          <div key={field.label}>
            <p className="text-xs font-medium text-muted-foreground">
              {field.label}
            </p>
            <p className="text-sm text-foreground">{field.value}</p>
          </div>
        ))}
        <CustomerInviteAction customer={customer} />
      </CardContent>
    </Card>
  );
};
