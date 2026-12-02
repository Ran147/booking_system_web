import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { Nullable } from "@/types";
import type { CustomerMetrics } from "../models";

interface CustomerMetricsCardsProps {
  readonly lastVisitLabel: Nullable<string>;
  readonly metrics: CustomerMetrics;
}

/** Total, cancelled, no-show and last visit over every booking (AS-4). */
export const CustomerMetricsCards = ({
  lastVisitLabel,
  metrics,
}: CustomerMetricsCardsProps): ReactElement => {
  const { t } = useTranslation([I18N_NAMESPACE.BUSINESS]);

  const metricItems = [
    {
      label: t("business:customers.profile.metrics.total"),
      value: String(metrics.totalCount),
    },
    {
      label: t("business:customers.profile.metrics.cancelled"),
      value: String(metrics.cancelledCount),
    },
    {
      label: t("business:customers.profile.metrics.noShow"),
      value: String(metrics.noShowCount),
    },
    {
      label: t("business:customers.profile.metrics.lastVisit"),
      value: lastVisitLabel ?? t("business:customers.profile.noVisits"),
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metricItems.map((metric) => (
        <Card key={metric.label}>
          <CardContent className="flex flex-col gap-1 pt-6">
            <p className="text-xs font-medium text-muted-foreground">
              {metric.label}
            </p>
            <p className="text-lg font-semibold text-foreground">
              {metric.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
