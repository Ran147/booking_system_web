import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  BUTTON_SIZE,
  BUTTON_VARIANT,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Tabs,
  type TabItem,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { Nullable } from "@/types";
import {
  CHART_METRIC,
  TREND_CHART,
  type ChartMetric,
} from "../constants/AdminDashboard.constants";
import type { FormattedTrendPoint } from "../models";

/**
 * Propiedades del grafico interactivo de evolucion mensual SaaS.
 */
export interface RevenueBookingsTrendChartProps {
  readonly activeTrendPoint: Nullable<FormattedTrendPoint>;
  readonly chartMetricTabs: readonly TabItem[];
  readonly onChartMetricChange: (tabId: string) => void;
  readonly onInspectMonth: (monthKey: string) => void;
  readonly selectedChartMetric: ChartMetric;
  readonly trendPoints: readonly FormattedTrendPoint[];
}

const MIN_VISIBLE_BAR_HEIGHT = 6;

const readPointValue = (
  point: FormattedTrendPoint,
  metric: ChartMetric,
): number =>
  metric === CHART_METRIC.REVENUE ? point.revenueInCents : point.bookingsCount;

export const RevenueBookingsTrendChart = ({
  activeTrendPoint,
  chartMetricTabs,
  onChartMetricChange,
  onInspectMonth,
  selectedChartMetric,
  trendPoints,
}: RevenueBookingsTrendChartProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.ADMIN);

  const metricLabel =
    selectedChartMetric === CHART_METRIC.REVENUE
      ? t("dashboard.charts.trend.revenueSeriesLabel")
      : t("dashboard.charts.trend.bookingsSeriesLabel");

  const maxMetricValue = Math.max(
    1,
    ...trendPoints.map((point) => readPointValue(point, selectedChartMetric)),
  );
  const plotWidth =
    TREND_CHART.WIDTH - TREND_CHART.PADDING_LEFT - TREND_CHART.PADDING_RIGHT;
  const plotHeight =
    TREND_CHART.HEIGHT - TREND_CHART.PADDING_TOP - TREND_CHART.PADDING_BOTTOM;
  const stepWidth =
    trendPoints.length > 0 ? plotWidth / trendPoints.length : plotWidth;
  const activeFillToken =
    selectedChartMetric === CHART_METRIC.REVENUE
      ? "var(--chart-1)"
      : "var(--chart-2)";

  const lineCoordinates = trendPoints
    .map((point, index) => {
      const value = readPointValue(point, selectedChartMetric);
      const centerX =
        TREND_CHART.PADDING_LEFT +
        index * stepWidth +
        stepWidth / TREND_CHART.HALF_DIVISOR;
      const pointY =
        TREND_CHART.PADDING_TOP +
        plotHeight -
        (value / maxMetricValue) * plotHeight;
      return `${centerX},${pointY}`;
    })
    .join(" ");

  return (
    <Card className="admin-dashboard-section">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>{t("dashboard.charts.trend.title")}</CardTitle>
          <CardDescription>
            {t("dashboard.charts.trend.subtitle")}
          </CardDescription>
        </div>
        <Tabs
          activeTabId={selectedChartMetric}
          ariaLabel={t("dashboard.charts.trend.tabsAriaLabel")}
          onTabChange={onChartMetricChange}
          tabs={chartMetricTabs}
        />
      </CardHeader>

      <CardContent className="space-y-4">
        {trendPoints.length === 0 ? (
          <EmptyState message={t("dashboard.charts.trend.empty")} />
        ) : (
          <>
            {activeTrendPoint ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-sm">
                <span className="font-medium text-foreground">
                  {t("dashboard.charts.trend.inspectedSummary", {
                    bookings: activeTrendPoint.formattedBookings,
                    month: activeTrendPoint.label,
                    revenue: activeTrendPoint.formattedRevenue,
                  })}
                </span>
                <Badge variant="secondary">
                  {t("dashboard.charts.trend.newBusinessesLabel", {
                    count: activeTrendPoint.newBusinessesCount,
                  })}
                </Badge>
              </div>
            ) : null}

            <svg
              aria-label={t("dashboard.charts.trend.ariaLabel", {
                count: trendPoints.length,
                metric: metricLabel,
              })}
              className="h-56 w-full overflow-visible"
              role="img"
              viewBox={`0 0 ${TREND_CHART.WIDTH} ${TREND_CHART.HEIGHT}`}
            >
              <title>{t("dashboard.charts.trend.title")}</title>
              <line
                stroke="var(--border)"
                strokeWidth="1"
                x1={TREND_CHART.PADDING_LEFT}
                x2={TREND_CHART.WIDTH - TREND_CHART.PADDING_RIGHT}
                y1={TREND_CHART.PADDING_TOP + plotHeight}
                y2={TREND_CHART.PADDING_TOP + plotHeight}
              />

              {trendPoints.map((point, index) => {
                const value = readPointValue(point, selectedChartMetric);
                const rawHeight = (value / maxMetricValue) * plotHeight;
                const barHeight =
                  value > 0
                    ? Math.max(MIN_VISIBLE_BAR_HEIGHT, rawHeight)
                    : MIN_VISIBLE_BAR_HEIGHT;
                const centerX =
                  TREND_CHART.PADDING_LEFT +
                  index * stepWidth +
                  stepWidth / TREND_CHART.HALF_DIVISOR;
                const barX =
                  centerX - TREND_CHART.BAR_WIDTH / TREND_CHART.HALF_DIVISOR;
                const barY = TREND_CHART.PADDING_TOP + plotHeight - barHeight;
                const isSelected =
                  activeTrendPoint?.monthKey === point.monthKey;

                return (
                  <g key={point.monthKey}>
                    <rect
                      fill={activeFillToken}
                      fillOpacity={
                        isSelected
                          ? TREND_CHART.SELECTED_BAR_OPACITY
                          : TREND_CHART.IDLE_BAR_OPACITY
                      }
                      height={barHeight}
                      rx={TREND_CHART.BAR_RADIUS}
                      width={TREND_CHART.BAR_WIDTH}
                      x={barX}
                      y={barY}
                    />
                    <text
                      fill="var(--muted-foreground)"
                      fontSize="12"
                      textAnchor="middle"
                      x={centerX}
                      y={TREND_CHART.HEIGHT - TREND_CHART.LABEL_BOTTOM_OFFSET}
                    >
                      {point.label}
                    </text>
                  </g>
                );
              })}

              {trendPoints.length > 1 ? (
                <polyline
                  fill="none"
                  points={lineCoordinates}
                  stroke="var(--chart-3)"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                />
              ) : null}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {t("dashboard.charts.trend.inspectHint")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {trendPoints.map((point) => (
                  <Button
                    key={point.monthKey}
                    onClick={() => onInspectMonth(point.monthKey)}
                    size={BUTTON_SIZE.SM}
                    variant={
                      activeTrendPoint?.monthKey === point.monthKey
                        ? BUTTON_VARIANT.DEFAULT
                        : BUTTON_VARIANT.GHOST
                    }
                  >
                    {point.label}
                  </Button>
                ))}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
