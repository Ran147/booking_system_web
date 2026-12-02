import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SelectFieldOption, TabItem } from "@/components/common";
import {
  ERROR_MESSAGE_KEY,
  FIREBASE_ERROR_CODE,
  I18N_NAMESPACE,
  ROUTE_PATH,
  TONE,
  VIEW_STATE,
  type ErrorMessageKey,
  type Tone,
  type ViewState,
} from "@/constants";
import { BUSINESS_STATUS } from "@/domain";
import type { Nullable } from "@/types";
import { formatDateTime, formatPrice } from "@/utils";
import { usePlatformMetricsQuery } from "../api/usePlatformMetricsQuery";
import {
  CHART_METRIC,
  DASHBOARD_FILTER,
  DASHBOARD_LIMIT,
  type ChartMetric,
  type DashboardTimeframe,
} from "../constants/AdminDashboard.constants";
import type {
  FormattedKpiTile,
  FormattedPlanPerformanceRow,
  FormattedTopBusinessRow,
  FormattedTrendPoint,
  MonthlyTrendPoint,
  PlatformMetrics,
  StatusDistributionSegment,
  UseAdminDashboardViewModelReturn,
} from "../models";
import { buildDashboardStorytelling } from "../utils/buildDashboardStorytelling";

const CHART_STROKE_TOKEN = Object.freeze({
  ACTIVE: "var(--chart-2)",
  INACTIVE: "var(--muted-foreground)",
  PENDING: "var(--warning)",
  REJECTED: "var(--destructive)",
  SUSPENDED: "var(--chart-3)",
} as const);

const BUSINESS_STATUS_TONE: Readonly<Record<string, Tone>> = Object.freeze({
  [BUSINESS_STATUS.ACTIVE]: TONE.SUCCESS,
  [BUSINESS_STATUS.INACTIVE]: TONE.NEUTRAL,
  [BUSINESS_STATUS.PENDING]: TONE.WARNING,
  [BUSINESS_STATUS.REJECTED]: TONE.DANGER,
  [BUSINESS_STATUS.SUSPENDED]: TONE.DANGER,
});

const MONTH_KEY_SEPARATOR = "-";
const MONTH_UTC_DAY = 15;
const FALLBACK_TIME_ZONE = "UTC";

const resolveBrowserTimeZone = (): string => {
  try {
    return (
      Intl.DateTimeFormat().resolvedOptions().timeZone || FALLBACK_TIME_ZONE
    );
  } catch {
    return FALLBACK_TIME_ZONE;
  }
};

const formatMonthKeyLabel = (monthKey: string, language: string): string => {
  const [yearPart, monthPart] = monthKey.split(MONTH_KEY_SEPARATOR);
  const year = Number(yearPart);
  const month = Number(monthPart);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1) {
    return monthKey;
  }
  const monthDate = new Date(Date.UTC(year, month - 1, MONTH_UTC_DAY));
  return new Intl.DateTimeFormat(language, {
    month: "short",
    timeZone: FALLBACK_TIME_ZONE,
  }).format(monthDate);
};

const sliceMonthlySeriesByTimeframe = (
  series: readonly MonthlyTrendPoint[],
  timeframe: DashboardTimeframe,
): readonly MonthlyTrendPoint[] => {
  if (timeframe === DASHBOARD_FILTER.LAST_30_DAYS) {
    return series.slice(-DASHBOARD_LIMIT.MONTHS_30D);
  }
  if (timeframe === DASHBOARD_FILTER.LAST_90_DAYS) {
    return series.slice(-DASHBOARD_LIMIT.MONTHS_90D);
  }
  return series.slice(-DASHBOARD_LIMIT.MONTHS_180D);
};

const resolveMetricsErrorKey = (error: unknown): ErrorMessageKey => {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error.code === FIREBASE_ERROR_CODE.FUNCTIONS_PERMISSION_DENIED ||
      error.code === FIREBASE_ERROR_CODE.PERMISSION_DENIED)
  ) {
    return ERROR_MESSAGE_KEY.PERMISSION_DENIED;
  }
  return ERROR_MESSAGE_KEY.NETWORK;
};

const calculatePercentage = (
  numerator: number,
  denominator: number,
): number => {
  if (denominator <= 0) {
    return 0;
  }
  return Math.round(
    (numerator / denominator) * DASHBOARD_LIMIT.PERCENT_MULTIPLIER,
  );
};

const isDashboardTimeframe = (value: string): value is DashboardTimeframe =>
  value === DASHBOARD_FILTER.ALL_TIME ||
  value === DASHBOARD_FILTER.LAST_30_DAYS ||
  value === DASHBOARD_FILTER.LAST_90_DAYS ||
  value === DASHBOARD_FILTER.LAST_180_DAYS;

const computeScopedTotals = (
  metrics: PlatformMetrics,
  selectedPlanId: string,
  selectedTimeframe: DashboardTimeframe,
  slicedSeries: readonly MonthlyTrendPoint[],
): {
  readonly activeBusinessesCount: number;
  readonly bookingsCount: number;
  readonly revenueInCents: number;
} => {
  if (selectedPlanId !== DASHBOARD_FILTER.ALL_PLANS) {
    const matchingPlan = metrics.planPerformance.find(
      (planMetric) => planMetric.planId === selectedPlanId,
    );
    return {
      activeBusinessesCount: matchingPlan?.activeBusinessesCount ?? 0,
      bookingsCount: matchingPlan?.bookingsCount ?? 0,
      revenueInCents: matchingPlan?.revenueInCents ?? 0,
    };
  }

  if (selectedTimeframe !== DASHBOARD_FILTER.ALL_TIME) {
    return {
      activeBusinessesCount: metrics.activeBusinessesCount,
      bookingsCount: slicedSeries.reduce(
        (accumulator, point) => accumulator + point.bookingsCount,
        0,
      ),
      revenueInCents: slicedSeries.reduce(
        (accumulator, point) => accumulator + point.revenueInCents,
        0,
      ),
    };
  }

  return {
    activeBusinessesCount: metrics.activeBusinessesCount,
    bookingsCount: metrics.totalBookingsCount,
    revenueInCents: metrics.totalRevenueInCents,
  };
};

export const useAdminDashboardViewModel =
  (): UseAdminDashboardViewModelReturn => {
    const { i18n, t } = useTranslation(I18N_NAMESPACE.ADMIN);
    const metricsQuery = usePlatformMetricsQuery();

    const [selectedTimeframe, setSelectedTimeframe] =
      useState<DashboardTimeframe>(DASHBOARD_FILTER.ALL_TIME);
    const [selectedPlanId, setSelectedPlanId] = useState<string>(
      DASHBOARD_FILTER.ALL_PLANS,
    );
    const [selectedChartMetric, setSelectedChartMetric] = useState<ChartMetric>(
      CHART_METRIC.REVENUE,
    );
    const [inspectedMonthKey, setInspectedMonthKey] =
      useState<Nullable<string>>(null);

    const language = i18n.language;
    const metrics = metricsQuery.data ?? null;

    const viewState: ViewState = useMemo(() => {
      if (metricsQuery.isPending) {
        return VIEW_STATE.LOADING;
      }
      if (metricsQuery.isError || !metrics) {
        return VIEW_STATE.ERROR;
      }
      return VIEW_STATE.READY;
    }, [metrics, metricsQuery.isError, metricsQuery.isPending]);

    const errorMessageKey = useMemo(
      () => resolveMetricsErrorKey(metricsQuery.error),
      [metricsQuery.error],
    );

    const handleTimeframeChange = useCallback((timeframe: string): void => {
      if (isDashboardTimeframe(timeframe)) {
        setSelectedTimeframe(timeframe);
        setInspectedMonthKey(null);
      }
    }, []);

    const handlePlanFilterChange = useCallback((planId: string): void => {
      setSelectedPlanId(planId);
    }, []);

    const handleChartMetricChange = useCallback((tabId: string): void => {
      if (tabId === CHART_METRIC.BOOKINGS || tabId === CHART_METRIC.REVENUE) {
        setSelectedChartMetric(tabId);
      }
    }, []);

    const handleInspectMonth = useCallback((monthKey: string): void => {
      setInspectedMonthKey(monthKey);
    }, []);

    const handleResetFilters = useCallback((): void => {
      setSelectedPlanId(DASHBOARD_FILTER.ALL_PLANS);
      setSelectedTimeframe(DASHBOARD_FILTER.ALL_TIME);
      setInspectedMonthKey(null);
    }, []);

    const handleRefresh = useCallback((): void => {
      void metricsQuery.refetch();
    }, [metricsQuery]);

    const hasActiveFilters =
      selectedPlanId !== DASHBOARD_FILTER.ALL_PLANS ||
      selectedTimeframe !== DASHBOARD_FILTER.ALL_TIME;

    const timeframeOptions: readonly SelectFieldOption[] = useMemo(
      () => [
        {
          label: t("dashboard.filters.timeframes.all"),
          value: DASHBOARD_FILTER.ALL_TIME,
        },
        {
          label: t("dashboard.filters.timeframes.30d"),
          value: DASHBOARD_FILTER.LAST_30_DAYS,
        },
        {
          label: t("dashboard.filters.timeframes.90d"),
          value: DASHBOARD_FILTER.LAST_90_DAYS,
        },
        {
          label: t("dashboard.filters.timeframes.180d"),
          value: DASHBOARD_FILTER.LAST_180_DAYS,
        },
      ],
      [t],
    );

    const planOptions: readonly SelectFieldOption[] = useMemo(() => {
      const baseOptions: SelectFieldOption[] = [
        {
          label: t("dashboard.filters.allPlans"),
          value: DASHBOARD_FILTER.ALL_PLANS,
        },
      ];
      if (!metrics) {
        return baseOptions;
      }
      return [
        ...baseOptions,
        ...metrics.planPerformance.map((planMetric) => ({
          label: planMetric.planName,
          value: planMetric.planId,
        })),
      ];
    }, [metrics, t]);

    const chartMetricTabs: readonly TabItem[] = useMemo(
      () => [
        {
          id: CHART_METRIC.REVENUE,
          label: t("dashboard.charts.trend.revenueSeriesLabel"),
        },
        {
          id: CHART_METRIC.BOOKINGS,
          label: t("dashboard.charts.trend.bookingsSeriesLabel"),
        },
      ],
      [t],
    );

    const trendPoints: readonly FormattedTrendPoint[] = useMemo(() => {
      if (!metrics) {
        return [];
      }
      const numberFormatter = new Intl.NumberFormat(language);
      const slicedSeries = sliceMonthlySeriesByTimeframe(
        metrics.monthlySeries,
        selectedTimeframe,
      );
      return slicedSeries.map((point) => ({
        bookingsCount: point.bookingsCount,
        formattedBookings: numberFormatter.format(point.bookingsCount),
        formattedRevenue: formatPrice(
          point.revenueInCents,
          metrics.currency,
          language,
        ),
        label: formatMonthKeyLabel(point.monthKey, language),
        monthKey: point.monthKey,
        newBusinessesCount: point.newBusinessesCount,
        revenueInCents: point.revenueInCents,
      }));
    }, [language, metrics, selectedTimeframe]);

    const activeTrendPoint: Nullable<FormattedTrendPoint> = useMemo(() => {
      if (trendPoints.length === 0) {
        return null;
      }
      if (inspectedMonthKey) {
        const matched = trendPoints.find(
          (point) => point.monthKey === inspectedMonthKey,
        );
        if (matched) {
          return matched;
        }
      }
      return trendPoints.at(-1) ?? null;
    }, [inspectedMonthKey, trendPoints]);

    const kpiTiles: readonly FormattedKpiTile[] = useMemo(() => {
      if (!metrics) {
        return [];
      }

      const numberFormatter = new Intl.NumberFormat(language);
      const decimalFormatter = new Intl.NumberFormat(language, {
        maximumFractionDigits: 1,
      });
      const slicedSeries = sliceMonthlySeriesByTimeframe(
        metrics.monthlySeries,
        selectedTimeframe,
      );
      const scopedTotals = computeScopedTotals(
        metrics,
        selectedPlanId,
        selectedTimeframe,
        slicedSeries,
      );

      const activeRatePercent = calculatePercentage(
        scopedTotals.activeBusinessesCount,
        metrics.businessStatusBreakdown.total,
      );
      const healthyBookingsCount =
        metrics.bookingStatusBreakdown.completed +
        metrics.bookingStatusBreakdown.confirmed;
      const completionRatePercent = calculatePercentage(
        healthyBookingsCount,
        metrics.totalBookingsCount,
      );
      const arpuInCents =
        scopedTotals.activeBusinessesCount > 0
          ? Math.round(
              scopedTotals.revenueInCents / scopedTotals.activeBusinessesCount,
            )
          : 0;
      const averageBookingsPerBusiness =
        scopedTotals.activeBusinessesCount > 0
          ? scopedTotals.bookingsCount / scopedTotals.activeBusinessesCount
          : 0;

      return [
        {
          formattedValue: numberFormatter.format(
            scopedTotals.activeBusinessesCount,
          ),
          helperText: t("dashboard.metrics.activeBusinesses.helper", {
            activeRate: activeRatePercent,
            total: numberFormatter.format(
              metrics.businessStatusBreakdown.total,
            ),
          }),
          id: "active-businesses",
          label: t("dashboard.metrics.activeBusinesses.label"),
          tone: TONE.SUCCESS,
        },
        {
          formattedValue: formatPrice(
            scopedTotals.revenueInCents,
            metrics.currency,
            language,
          ),
          helperText: t("dashboard.metrics.totalRevenue.helper"),
          id: "total-revenue",
          label: t("dashboard.metrics.totalRevenue.label"),
          tone: TONE.SUCCESS,
        },
        {
          formattedValue: numberFormatter.format(scopedTotals.bookingsCount),
          helperText: t("dashboard.metrics.totalBookings.helper", {
            completionRate: completionRatePercent,
          }),
          id: "total-bookings",
          label: t("dashboard.metrics.totalBookings.label"),
          tone: TONE.NEUTRAL,
        },
        {
          formattedValue: formatPrice(arpuInCents, metrics.currency, language),
          helperText: t("dashboard.metrics.arpu.helper", {
            avgBookings: decimalFormatter.format(averageBookingsPerBusiness),
          }),
          id: "arpu",
          label: t("dashboard.metrics.arpu.label"),
          tone: TONE.NEUTRAL,
        },
      ];
    }, [language, metrics, selectedPlanId, selectedTimeframe, t]);

    const storytelling = useMemo(() => {
      if (!metrics) {
        return null;
      }
      const slicedSeries = sliceMonthlySeriesByTimeframe(
        metrics.monthlySeries,
        selectedTimeframe,
      );
      const scopedTotals = computeScopedTotals(
        metrics,
        selectedPlanId,
        selectedTimeframe,
        slicedSeries,
      );
      return buildDashboardStorytelling({
        activeBusinessesCount: scopedTotals.activeBusinessesCount,
        currency: metrics.currency,
        language,
        metrics,
        scopedBookingsCount: scopedTotals.bookingsCount,
        scopedRevenueInCents: scopedTotals.revenueInCents,
        translate: t,
      });
    }, [language, metrics, selectedPlanId, selectedTimeframe, t]);

    const businessStatusSegments: readonly StatusDistributionSegment[] =
      useMemo(() => {
        if (!metrics) {
          return [];
        }
        const total = metrics.businessStatusBreakdown.total;
        return [
          {
            count: metrics.businessStatusBreakdown.active,
            id: BUSINESS_STATUS.ACTIVE,
            label: t("dashboard.charts.businessHealth.statuses.active"),
            percentage: calculatePercentage(
              metrics.businessStatusBreakdown.active,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.ACTIVE,
            tone: TONE.SUCCESS,
          },
          {
            count: metrics.businessStatusBreakdown.pending,
            id: BUSINESS_STATUS.PENDING,
            label: t("dashboard.charts.businessHealth.statuses.pending"),
            percentage: calculatePercentage(
              metrics.businessStatusBreakdown.pending,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.PENDING,
            tone: TONE.WARNING,
          },
          {
            count: metrics.businessStatusBreakdown.suspended,
            id: BUSINESS_STATUS.SUSPENDED,
            label: t("dashboard.charts.businessHealth.statuses.suspended"),
            percentage: calculatePercentage(
              metrics.businessStatusBreakdown.suspended,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.SUSPENDED,
            tone: TONE.DANGER,
          },
          {
            count: metrics.businessStatusBreakdown.inactive,
            id: BUSINESS_STATUS.INACTIVE,
            label: t("dashboard.charts.businessHealth.statuses.inactive"),
            percentage: calculatePercentage(
              metrics.businessStatusBreakdown.inactive,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.INACTIVE,
            tone: TONE.NEUTRAL,
          },
          {
            count: metrics.businessStatusBreakdown.rejected,
            id: BUSINESS_STATUS.REJECTED,
            label: t("dashboard.charts.businessHealth.statuses.rejected"),
            percentage: calculatePercentage(
              metrics.businessStatusBreakdown.rejected,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.REJECTED,
            tone: TONE.DANGER,
          },
        ];
      }, [metrics, t]);

    const bookingFunnelSegments: readonly StatusDistributionSegment[] =
      useMemo(() => {
        if (!metrics) {
          return [];
        }
        const total = metrics.totalBookingsCount;
        return [
          {
            count: metrics.bookingStatusBreakdown.completed,
            id: "completed",
            label: t("dashboard.charts.bookingFunnel.statuses.completed"),
            percentage: calculatePercentage(
              metrics.bookingStatusBreakdown.completed,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.ACTIVE,
            tone: TONE.SUCCESS,
          },
          {
            count: metrics.bookingStatusBreakdown.confirmed,
            id: "confirmed",
            label: t("dashboard.charts.bookingFunnel.statuses.confirmed"),
            percentage: calculatePercentage(
              metrics.bookingStatusBreakdown.confirmed,
              total,
            ),
            strokeToken: "var(--chart-1)",
            tone: TONE.NEUTRAL,
          },
          {
            count: metrics.bookingStatusBreakdown.pending,
            id: "pending",
            label: t("dashboard.charts.bookingFunnel.statuses.pending"),
            percentage: calculatePercentage(
              metrics.bookingStatusBreakdown.pending,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.PENDING,
            tone: TONE.WARNING,
          },
          {
            count: metrics.bookingStatusBreakdown.cancelled,
            id: "cancelled",
            label: t("dashboard.charts.bookingFunnel.statuses.cancelled"),
            percentage: calculatePercentage(
              metrics.bookingStatusBreakdown.cancelled,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.REJECTED,
            tone: TONE.DANGER,
          },
          {
            count: metrics.bookingStatusBreakdown.noShow,
            id: "noShow",
            label: t("dashboard.charts.bookingFunnel.statuses.noShow"),
            percentage: calculatePercentage(
              metrics.bookingStatusBreakdown.noShow,
              total,
            ),
            strokeToken: CHART_STROKE_TOKEN.INACTIVE,
            tone: TONE.NEUTRAL,
          },
        ];
      }, [metrics, t]);

    const planPerformanceRows: readonly FormattedPlanPerformanceRow[] =
      useMemo(() => {
        if (!metrics) {
          return [];
        }
        const numberFormatter = new Intl.NumberFormat(language);
        const filteredPlans =
          selectedPlanId === DASHBOARD_FILTER.ALL_PLANS
            ? metrics.planPerformance
            : metrics.planPerformance.filter(
                (planMetric) => planMetric.planId === selectedPlanId,
              );

        return filteredPlans.map((planMetric) => ({
          activeBusinessesCount: planMetric.activeBusinessesCount,
          formattedBookings: numberFormatter.format(planMetric.bookingsCount),
          formattedRevenue: formatPrice(
            planMetric.revenueInCents,
            metrics.currency,
            language,
          ),
          planId: planMetric.planId,
          planName: planMetric.planName,
          revenueSharePercent: calculatePercentage(
            planMetric.revenueInCents,
            metrics.totalRevenueInCents,
          ),
        }));
      }, [language, metrics, selectedPlanId]);

    const topBusinessRows: readonly FormattedTopBusinessRow[] = useMemo(() => {
      if (!metrics) {
        return [];
      }
      const numberFormatter = new Intl.NumberFormat(language);
      const filteredBusinesses =
        selectedPlanId === DASHBOARD_FILTER.ALL_PLANS
          ? metrics.topBusinesses
          : metrics.topBusinesses.filter(
              (businessMetric) => businessMetric.planId === selectedPlanId,
            );

      return filteredBusinesses.map((businessMetric) => ({
        businessId: businessMetric.businessId,
        businessName: businessMetric.businessName,
        formattedBookings: numberFormatter.format(businessMetric.bookingsCount),
        formattedRevenue: formatPrice(
          businessMetric.revenueInCents,
          metrics.currency,
          language,
        ),
        planName: businessMetric.planName,
        profilePath: `${ROUTE_PATH.ADMIN.ROOT}/${ROUTE_PATH.ADMIN.BUSINESSES}/${businessMetric.businessId}`,
        statusLabel: t(
          `dashboard.charts.businessHealth.statuses.${businessMetric.status}`,
          { defaultValue: businessMetric.status },
        ),
        statusTone: BUSINESS_STATUS_TONE[businessMetric.status] ?? TONE.NEUTRAL,
      }));
    }, [language, metrics, selectedPlanId, t]);

    const computedAtLabel: Nullable<string> = useMemo(() => {
      if (!metrics) {
        return null;
      }
      const computedDate = new Date(metrics.computedAt);
      if (Number.isNaN(computedDate.getTime())) {
        return null;
      }
      return t("dashboard.computedAt", {
        timestamp: formatDateTime(
          computedDate,
          resolveBrowserTimeZone(),
          language,
        ),
      });
    }, [language, metrics, t]);

    return {
      activeTrendPoint,
      bookingFunnelSegments,
      businessStatusSegments,
      chartMetricTabs,
      computedAtLabel,
      errorMessageKey,
      handleChartMetricChange,
      handleInspectMonth,
      handlePlanFilterChange,
      handleRefresh,
      handleResetFilters,
      handleTimeframeChange,
      hasActiveFilters,
      isFetching: metricsQuery.isFetching,
      kpiTiles,
      planOptions,
      planPerformanceRows,
      selectedChartMetric,
      selectedPlanId,
      selectedTimeframe,
      storytelling,
      timeframeOptions,
      topBusinessRows,
      totalBusinessesCount: metrics?.businessStatusBreakdown.total ?? 0,
      trendPoints,
      viewState,
    };
  };
