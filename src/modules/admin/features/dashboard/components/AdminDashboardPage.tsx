import type { ReactElement } from "react";
import { VIEW_STATE } from "@/constants";
import { BusinessHealthDistributionChart } from "./BusinessHealthDistributionChart";
import { DashboardHeader } from "./DashboardHeader";
import { PlanAndBookingBreakdownGrid } from "./PlanAndBookingBreakdownGrid";
import { PlatformKpiGrid } from "./PlatformKpiGrid";
import { PlatformStorytellingBanner } from "./PlatformStorytellingBanner";
import { RevenueBookingsTrendChart } from "./RevenueBookingsTrendChart";
import { SubscriptionAlertsPanel } from "./SubscriptionAlertsPanel";
import { TopBusinessesTable } from "./TopBusinessesTable";
import { useAdminDashboardViewModel } from "../hooks/useAdminDashboardViewModel";
import "../styles/dashboard.css";

export const AdminDashboardPage = (): ReactElement => {
  const viewModel = useAdminDashboardViewModel();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <DashboardHeader
        computedAtLabel={viewModel.computedAtLabel}
        hasActiveFilters={viewModel.hasActiveFilters}
        isFetching={viewModel.isFetching}
        onPlanFilterChange={viewModel.handlePlanFilterChange}
        onRefresh={viewModel.handleRefresh}
        onResetFilters={viewModel.handleResetFilters}
        onTimeframeChange={viewModel.handleTimeframeChange}
        planOptions={viewModel.planOptions}
        selectedPlanId={viewModel.selectedPlanId}
        selectedTimeframe={viewModel.selectedTimeframe}
        timeframeOptions={viewModel.timeframeOptions}
      />

      <PlatformKpiGrid
        errorMessageKey={viewModel.errorMessageKey}
        kpiTiles={viewModel.kpiTiles}
        onRetry={viewModel.handleRefresh}
        viewState={viewModel.viewState}
      />

      <SubscriptionAlertsPanel />

      {viewModel.viewState === VIEW_STATE.READY && viewModel.storytelling ? (
        <>
          <PlatformStorytellingBanner storytelling={viewModel.storytelling} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <RevenueBookingsTrendChart
                activeTrendPoint={viewModel.activeTrendPoint}
                chartMetricTabs={viewModel.chartMetricTabs}
                onChartMetricChange={viewModel.handleChartMetricChange}
                onInspectMonth={viewModel.handleInspectMonth}
                selectedChartMetric={viewModel.selectedChartMetric}
                trendPoints={viewModel.trendPoints}
              />
            </div>

            <BusinessHealthDistributionChart
              segments={viewModel.businessStatusSegments}
              totalBusinessesCount={viewModel.totalBusinessesCount}
            />
          </div>

          <PlanAndBookingBreakdownGrid
            bookingFunnelSegments={viewModel.bookingFunnelSegments}
            planPerformanceRows={viewModel.planPerformanceRows}
          />

          <TopBusinessesTable rows={viewModel.topBusinessRows} />
        </>
      ) : null}
    </div>
  );
};
