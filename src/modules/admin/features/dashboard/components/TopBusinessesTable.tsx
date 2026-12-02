import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  AppLink,
  APP_LINK_VARIANT,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { FormattedTopBusinessRow } from "../models";

/**
 * Propiedades de la tabla responsiva de negocios con mayor rendimiento.
 */
export interface TopBusinessesTableProps {
  readonly rows: readonly FormattedTopBusinessRow[];
}

export const TopBusinessesTable = ({
  rows,
}: TopBusinessesTableProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.ADMIN);

  return (
    <Card className="admin-dashboard-section">
      <CardHeader>
        <CardTitle id="top-businesses-table-heading">
          {t("dashboard.topBusinesses.title")}
        </CardTitle>
        <CardDescription>
          {t("dashboard.topBusinesses.subtitle")}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {rows.length === 0 ? (
          <EmptyState message={t("dashboard.topBusinesses.empty")} />
        ) : (
          <div
            aria-labelledby="top-businesses-table-heading"
            className="admin-dashboard-table-region"
            role="region"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    {t("dashboard.topBusinesses.columns.business")}
                  </TableHead>
                  <TableHead>
                    {t("dashboard.topBusinesses.columns.plan")}
                  </TableHead>
                  <TableHead>
                    {t("dashboard.topBusinesses.columns.status")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("dashboard.topBusinesses.columns.bookings")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("dashboard.topBusinesses.columns.revenue")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("dashboard.topBusinesses.columns.action")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((businessRow) => (
                  <TableRow key={businessRow.businessId}>
                    <TableCell className="font-medium text-foreground">
                      {businessRow.businessName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {businessRow.planName}
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={businessRow.statusTone}>
                        {businessRow.statusLabel}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="text-right font-medium text-foreground">
                      {businessRow.formattedBookings}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-foreground">
                      {businessRow.formattedRevenue}
                    </TableCell>
                    <TableCell className="text-right">
                      <AppLink
                        to={businessRow.profilePath}
                        variant={APP_LINK_VARIANT.TEXT}
                      >
                        {t("dashboard.topBusinesses.viewProfile")}
                      </AppLink>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
