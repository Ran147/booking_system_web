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
import {
  DASHBOARD_LIMIT,
  DONUT_CHART,
} from "../constants/AdminDashboard.constants";
import type { StatusDistributionSegment } from "../models";

/**
 * Propiedades del grafico circular de salud del portafolio de negocios.
 */
export interface BusinessHealthDistributionChartProps {
  readonly segments: readonly StatusDistributionSegment[];
  readonly totalBusinessesCount: number;
}

const CIRCUMFERENCE =
  DONUT_CHART.CIRCUMFERENCE_MULTIPLIER * Math.PI * DONUT_CHART.RADIUS;

interface RenderedDonutArc {
  readonly dashArray: string;
  readonly dashOffset: number;
  readonly id: string;
  readonly strokeToken: string;
}

const buildRenderedArcs = (
  segments: readonly StatusDistributionSegment[],
  totalBusinessesCount: number,
): readonly RenderedDonutArc[] => {
  const result = segments
    .filter((segment) => segment.count > 0)
    .reduce<{
      readonly accumulatedOffset: number;
      readonly arcs: readonly RenderedDonutArc[];
    }>(
      (state, segment) => {
        const fraction =
          totalBusinessesCount > 0 ? segment.count / totalBusinessesCount : 0;
        const strokeLength = fraction * CIRCUMFERENCE;
        return {
          accumulatedOffset: state.accumulatedOffset + strokeLength,
          arcs: [
            ...state.arcs,
            {
              dashArray: `${strokeLength} ${CIRCUMFERENCE - strokeLength}`,
              dashOffset: -state.accumulatedOffset,
              id: segment.id,
              strokeToken: segment.strokeToken,
            },
          ],
        };
      },
      { accumulatedOffset: 0, arcs: [] },
    );

  return result.arcs;
};

export const BusinessHealthDistributionChart = ({
  segments,
  totalBusinessesCount,
}: BusinessHealthDistributionChartProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.ADMIN);
  const renderedArcs = buildRenderedArcs(segments, totalBusinessesCount);

  return (
    <Card className="admin-dashboard-section">
      <CardHeader>
        <CardTitle>{t("dashboard.charts.businessHealth.title")}</CardTitle>
        <CardDescription>
          {t("dashboard.charts.businessHealth.subtitle")}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {totalBusinessesCount === 0 ? (
          <EmptyState message={t("dashboard.charts.businessHealth.empty")} />
        ) : (
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <svg
              aria-label={t("dashboard.charts.businessHealth.ariaLabel", {
                total: totalBusinessesCount,
              })}
              className="h-36 w-36 shrink-0"
              role="img"
              viewBox={DONUT_CHART.VIEW_BOX}
            >
              <title>{t("dashboard.charts.businessHealth.title")}</title>
              <circle
                cx={DONUT_CHART.CENTER}
                cy={DONUT_CHART.CENTER}
                fill="none"
                r={DONUT_CHART.RADIUS}
                stroke="var(--muted)"
                strokeWidth={DONUT_CHART.STROKE_WIDTH}
              />
              {renderedArcs.map((arc) => (
                <circle
                  cx={DONUT_CHART.CENTER}
                  cy={DONUT_CHART.CENTER}
                  fill="none"
                  key={arc.id}
                  r={DONUT_CHART.RADIUS}
                  stroke={arc.strokeToken}
                  strokeDasharray={arc.dashArray}
                  strokeDashoffset={arc.dashOffset}
                  strokeWidth={DONUT_CHART.STROKE_WIDTH}
                  transform={`rotate(-90 ${DONUT_CHART.CENTER} ${DONUT_CHART.CENTER})`}
                />
              ))}
              <text
                className="fill-foreground text-xl font-bold"
                dominantBaseline="central"
                textAnchor="middle"
                x={DONUT_CHART.CENTER}
                y={DONUT_CHART.CENTER - DONUT_CHART.VALUE_OFFSET_Y}
              >
                {totalBusinessesCount}
              </text>
              <text
                className="fill-muted-foreground text-[10px]"
                dominantBaseline="central"
                textAnchor="middle"
                x={DONUT_CHART.CENTER}
                y={DONUT_CHART.CENTER + DONUT_CHART.LABEL_OFFSET_Y}
              >
                {t("dashboard.charts.businessHealth.centerLabel")}
              </text>
            </svg>

            <ul className="w-full space-y-2.5">
              {segments.map((segment) => (
                <li
                  className="flex items-center justify-between gap-3 text-sm"
                  key={segment.id}
                >
                  <StatusBadge tone={segment.tone}>{segment.label}</StatusBadge>
                  <span className="font-medium text-foreground">
                    {segment.count}{" "}
                    <span className="text-xs text-muted-foreground">
                      (
                      {Math.min(
                        DASHBOARD_LIMIT.PERCENT_MULTIPLIER,
                        segment.percentage,
                      )}
                      %)
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
