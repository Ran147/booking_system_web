import type { TFunction } from "i18next";
import { TONE, type Tone } from "@/constants";
import { formatPrice } from "@/utils";
import {
  DASHBOARD_LIMIT,
  DASHBOARD_STORY_PULSE,
  DASHBOARD_THRESHOLD,
  type DashboardStoryPulse,
} from "../constants/AdminDashboard.constants";
import type {
  DashboardStorytellingView,
  PlatformMetrics,
  StorytellingHighlight,
} from "../models";

export interface BuildDashboardStorytellingInput {
  readonly activeBusinessesCount: number;
  readonly currency: string;
  readonly language: string;
  readonly metrics: PlatformMetrics;
  readonly scopedBookingsCount: number;
  readonly scopedRevenueInCents: number;
  readonly translate: TFunction<"admin">;
}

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

const resolveStoryPulse = (
  activeBusinessesCount: number,
  totalBusinessesCount: number,
  pendingBusinessesCount: number,
  cancellationRatePercent: number,
): { readonly pulse: DashboardStoryPulse; readonly pulseTone: Tone } => {
  if (totalBusinessesCount === 0 || activeBusinessesCount === 0) {
    return {
      pulse: DASHBOARD_STORY_PULSE.EMERGING,
      pulseTone: TONE.NEUTRAL,
    };
  }

  const activeRatePercent = calculatePercentage(
    activeBusinessesCount,
    totalBusinessesCount,
  );

  if (activeRatePercent < DASHBOARD_THRESHOLD.WARNING_ACTIVE_RATE_PERCENT) {
    return {
      pulse: DASHBOARD_STORY_PULSE.CRITICAL,
      pulseTone: TONE.DANGER,
    };
  }

  if (
    activeRatePercent < DASHBOARD_THRESHOLD.STRONG_ACTIVE_RATE_PERCENT ||
    pendingBusinessesCount > 0 ||
    cancellationRatePercent >=
      DASHBOARD_THRESHOLD.HIGH_CANCELLATION_RATE_PERCENT
  ) {
    return {
      pulse: DASHBOARD_STORY_PULSE.ATTENTION,
      pulseTone: TONE.WARNING,
    };
  }

  return {
    pulse: DASHBOARD_STORY_PULSE.HEALTHY,
    pulseTone: TONE.SUCCESS,
  };
};

export const buildDashboardStorytelling = ({
  activeBusinessesCount,
  currency,
  language,
  metrics,
  scopedBookingsCount,
  scopedRevenueInCents,
  translate,
}: BuildDashboardStorytellingInput): DashboardStorytellingView => {
  const numberFormatter = new Intl.NumberFormat(language);
  const decimalFormatter = new Intl.NumberFormat(language, {
    maximumFractionDigits: 1,
  });

  const totalBusinessesCount = metrics.businessStatusBreakdown.total;
  const pendingBusinessesCount = metrics.businessStatusBreakdown.pending;
  const activeRatePercent = calculatePercentage(
    activeBusinessesCount,
    totalBusinessesCount,
  );

  const cancelledAndNoShowCount =
    metrics.bookingStatusBreakdown.cancelled +
    metrics.bookingStatusBreakdown.noShow;
  const cancellationRatePercent = calculatePercentage(
    cancelledAndNoShowCount,
    metrics.totalBookingsCount,
  );

  const arpuInCents =
    activeBusinessesCount > 0
      ? Math.round(scopedRevenueInCents / activeBusinessesCount)
      : 0;
  const averageBookingsPerActive =
    activeBusinessesCount > 0 ? scopedBookingsCount / activeBusinessesCount : 0;

  const formattedRevenue = formatPrice(
    scopedRevenueInCents,
    currency,
    language,
  );
  const formattedArpu = formatPrice(arpuInCents, currency, language);
  const formattedBookings = numberFormatter.format(scopedBookingsCount);
  const formattedAverageBookings = decimalFormatter.format(
    averageBookingsPerActive,
  );

  const { pulse, pulseTone } = resolveStoryPulse(
    activeBusinessesCount,
    totalBusinessesCount,
    pendingBusinessesCount,
    cancellationRatePercent,
  );

  const leadingPlan = metrics.planPerformance[0] ?? null;
  const leadingPlanRevenueSharePercent = leadingPlan
    ? calculatePercentage(
        leadingPlan.revenueInCents,
        metrics.totalRevenueInCents,
      )
    : 0;

  const highlights: StorytellingHighlight[] = [
    {
      description:
        leadingPlan && leadingPlan.revenueInCents > 0
          ? translate(
              "dashboard.storytelling.highlights.planLeader.description",
              {
                planName: leadingPlan.planName,
                revenue: formatPrice(
                  leadingPlan.revenueInCents,
                  currency,
                  language,
                ),
                sharePercent: leadingPlanRevenueSharePercent,
              },
            )
          : translate(
              "dashboard.storytelling.highlights.planLeader.noRevenueDescription",
            ),
      id: "plan-leader",
      metricLabel:
        leadingPlan && leadingPlan.revenueInCents > 0
          ? `${leadingPlanRevenueSharePercent}%`
          : "0%",
      title: translate("dashboard.storytelling.highlights.planLeader.title"),
      tone:
        leadingPlan && leadingPlan.revenueInCents > 0
          ? TONE.SUCCESS
          : TONE.NEUTRAL,
    },
    {
      description:
        pendingBusinessesCount > 0
          ? translate(
              "dashboard.storytelling.highlights.pendingBacklog.description",
              { pendingCount: numberFormatter.format(pendingBusinessesCount) },
            )
          : translate(
              "dashboard.storytelling.highlights.pendingBacklog.noPendingDescription",
            ),
      id: "pending-backlog",
      metricLabel: numberFormatter.format(pendingBusinessesCount),
      title: translate(
        "dashboard.storytelling.highlights.pendingBacklog.title",
      ),
      tone: pendingBusinessesCount > 0 ? TONE.WARNING : TONE.SUCCESS,
    },
    {
      description: translate(
        "dashboard.storytelling.highlights.bookingsMomentum.description",
        {
          avgBookings: formattedAverageBookings,
          cancellationRate: cancellationRatePercent,
        },
      ),
      id: "bookings-momentum",
      metricLabel: formattedAverageBookings,
      title: translate(
        "dashboard.storytelling.highlights.bookingsMomentum.title",
      ),
      tone:
        cancellationRatePercent >=
        DASHBOARD_THRESHOLD.HIGH_CANCELLATION_RATE_PERCENT
          ? TONE.WARNING
          : TONE.SUCCESS,
    },
  ];

  return {
    headline: translate(`dashboard.storytelling.headlines.${pulse}`),
    highlights,
    narrative: translate(`dashboard.storytelling.narratives.${pulse}`, {
      activeCount: numberFormatter.format(activeBusinessesCount),
      activeRate: activeRatePercent,
      arpu: formattedArpu,
      bookings: formattedBookings,
      pendingCount: numberFormatter.format(pendingBusinessesCount),
      revenue: formattedRevenue,
      totalCount: numberFormatter.format(totalBusinessesCount),
    }),
    pulse,
    pulseLabel: translate(`dashboard.storytelling.pulses.${pulse}`),
    pulseTone,
  };
};
