import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { PROGRESS_BAR_SVG } from "../constants/AdminDashboard.constants";
import type {
  FormattedPlanPerformanceRow,
  StatusDistributionSegment,
} from "../models";

/**
 * Propiedades de las tarjetas de desglose comercial por plan y embudo de reservas.
 */
export interface PlanAndBookingBreakdownGridProps {
  readonly bookingFunnelSegments: readonly StatusDistributionSegment[];
  readonly planPerformanceRows: readonly FormattedPlanPerformanceRow[];
}

export const PlanAndBookingBreakdownGrid = ({
  bookingFunnelSegments,
  planPerformanceRows,
}: PlanAndBookingBreakdownGridProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.ADMIN);
  const hasBookings = bookingFunnelSegments.some(
    (segment) => segment.count > 0,
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card className="admin-dashboard-section">
        <CardHeader>
          <CardTitle>{t("dashboard.charts.planPerformance.title")}</CardTitle>
          <CardDescription>
            {t("dashboard.charts.planPerformance.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {planPerformanceRows.length === 0 ? (
            <EmptyState message={t("dashboard.charts.planPerformance.empty")} />
          ) : (
            <ul className="space-y-4">
              {planPerformanceRows.map((planRow) => (
                <li className="space-y-1.5" key={planRow.planId}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-foreground">
                      {planRow.planName}
                    </span>
                    <span className="font-semibold text-foreground">
                      {planRow.formattedRevenue}
                    </span>
                  </div>
                  <svg
                    aria-hidden="true"
                    className="h-2.5 w-full overflow-hidden rounded-full"
                    preserveAspectRatio="none"
                    viewBox={PROGRESS_BAR_SVG.VIEW_BOX}
                  >
                    <rect
                      fill="var(--muted)"
                      height={PROGRESS_BAR_SVG.HEIGHT}
                      rx={PROGRESS_BAR_SVG.RADIUS}
                      width={PROGRESS_BAR_SVG.WIDTH}
                    />
                    <rect
                      fill="var(--primary)"
                      height={PROGRESS_BAR_SVG.HEIGHT}
                      rx={PROGRESS_BAR_SVG.RADIUS}
                      width={planRow.revenueSharePercent}
                    />
                  </svg>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {t("dashboard.charts.planPerformance.activeCount", {
                        count: planRow.activeBusinessesCount,
                      })}{" "}
                      ·{" "}
                      {t("dashboard.charts.planPerformance.bookingsCount", {
                        count: planRow.formattedBookings,
                      })}
                    </span>
                    <span>
                      {t("dashboard.charts.planPerformance.shareLabel", {
                        percent: planRow.revenueSharePercent,
                      })}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="admin-dashboard-section">
        <CardHeader>
          <CardTitle>{t("dashboard.charts.bookingFunnel.title")}</CardTitle>
          <CardDescription>
            {t("dashboard.charts.bookingFunnel.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasBookings ? (
            <EmptyState message={t("dashboard.charts.bookingFunnel.empty")} />
          ) : (
            <ul className="space-y-3.5">
              {bookingFunnelSegments.map((segment) => (
                <li className="space-y-1.5" key={segment.id}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <StatusBadge tone={segment.tone}>
                      {segment.label}
                    </StatusBadge>
                    <span className="font-medium text-foreground">
                      {segment.count} ({segment.percentage}%)
                    </span>
                  </div>
                  <svg
                    aria-hidden="true"
                    className="h-2 w-full overflow-hidden rounded-full"
                    preserveAspectRatio="none"
                    viewBox={PROGRESS_BAR_SVG.VIEW_BOX}
                  >
                    <rect
                      fill="var(--muted)"
                      height={PROGRESS_BAR_SVG.HEIGHT}
                      rx={PROGRESS_BAR_SVG.RADIUS}
                      width={PROGRESS_BAR_SVG.WIDTH}
                    />
                    <rect
                      fill="var(--secondary)"
                      height={PROGRESS_BAR_SVG.HEIGHT}
                      rx={PROGRESS_BAR_SVG.RADIUS}
                      width={segment.percentage}
                    />
                  </svg>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
