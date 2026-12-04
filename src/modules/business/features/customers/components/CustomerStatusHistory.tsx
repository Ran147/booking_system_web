import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { CUSTOMER_STATUS_TONE } from "@/domain";
import { useCustomerStatusHistoryViewModel } from "../hooks";
import type { CustomerDetail } from "../models";

interface CustomerStatusHistoryProps {
  readonly customer: CustomerDetail;
}

/**
 * "Historial de estados" of the profile (AC-KAN-94-05): each block and
 * unblock with its note and date, newest first.
 */
export const CustomerStatusHistory = ({
  customer,
}: CustomerStatusHistoryProps): ReactElement => {
  const { t } = useTranslation([
    I18N_NAMESPACE.BUSINESS,
    I18N_NAMESPACE.COMMON,
  ]);
  const rows = useCustomerStatusHistoryViewModel(customer);
  const title = t("business:customers.statusHistory.title");

  return (
    <section aria-label={title}>
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <EmptyState message={t("business:customers.statusHistory.empty")} />
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {rows.map((row) => (
                <li className="flex flex-col gap-1 py-3" key={row.key}>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={CUSTOMER_STATUS_TONE[row.status]}>
                      {t(`common:customerStatus.${row.status}`)}
                    </StatusBadge>
                    <time className="text-xs text-muted-foreground">
                      {row.formattedDate}
                    </time>
                  </div>
                  <p className="whitespace-pre-line break-words text-sm text-foreground">
                    {row.note}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
};
