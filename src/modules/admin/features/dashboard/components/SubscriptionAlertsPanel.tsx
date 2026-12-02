import { AlertTriangle, ArrowRight, Clock } from "lucide-react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  AppLink,
  APP_LINK_VARIANT,
  Badge,
  Button,
  BUTTON_SIZE,
  BUTTON_VARIANT,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Spinner,
  StatusBadge,
  Tabs,
} from "@/components/common";
import { I18N_NAMESPACE, VIEW_STATE } from "@/constants";
import { SUBSCRIPTION_ALERT_KIND } from "../constants/SubscriptionAlerts.constants";
import { useSubscriptionAlertsViewModel } from "../hooks/useSubscriptionAlertsViewModel";

export const SubscriptionAlertsPanel = (): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.ADMIN);
  const viewModel = useSubscriptionAlertsViewModel();

  return (
    <section
      aria-labelledby="subscription-alerts-heading"
      className="admin-dashboard-section"
    >
      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <AlertTriangle
                aria-hidden="true"
                className="h-5 w-5 text-warning"
              />
              <CardTitle id="subscription-alerts-heading">
                {t("dashboard.alerts.title")}
              </CardTitle>
              {viewModel.totalCount > 0 ? (
                <Badge variant="destructive">
                  {t("dashboard.alerts.totalCountBadge", {
                    count: viewModel.totalCount,
                  })}
                </Badge>
              ) : null}
              {viewModel.formattedRevenueAtRisk ? (
                <Badge variant="outline">
                  {t("dashboard.alerts.revenueAtRisk", {
                    amount: viewModel.formattedRevenueAtRisk,
                  })}
                </Badge>
              ) : null}
            </div>
            <CardDescription>{t("dashboard.alerts.subtitle")}</CardDescription>
          </div>

          <Tabs
            activeTabId={viewModel.selectedFilter}
            ariaLabel={t("dashboard.alerts.filtersAriaLabel")}
            onTabChange={viewModel.handleFilterChange}
            tabs={viewModel.filterTabs}
          />
        </CardHeader>

        <CardContent>
          {viewModel.viewState === VIEW_STATE.LOADING ? (
            <div
              aria-busy="true"
              aria-label={t("dashboard.alerts.loadingLabel")}
              className="flex items-center justify-center gap-3 py-8 text-sm text-muted-foreground"
              role="status"
            >
              <Spinner />
              <span>{t("dashboard.alerts.loadingLabel")}</span>
            </div>
          ) : null}

          {viewModel.viewState === VIEW_STATE.ERROR ? (
            <ErrorState
              messageKey={viewModel.errorMessageKey}
              onRetry={viewModel.handleRetry}
              retryLabel={t("dashboard.alerts.retry")}
            />
          ) : null}

          {viewModel.viewState === VIEW_STATE.EMPTY ? (
            <EmptyState message={t("dashboard.alerts.empty")} />
          ) : null}

          {viewModel.viewState === VIEW_STATE.READY ? (
            <ul className="divide-y divide-border">
              {viewModel.alerts.map((alert) => {
                const isPastDue =
                  alert.alertKind === SUBSCRIPTION_ALERT_KIND.PAST_DUE;

                return (
                  <li
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    key={alert.businessId}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {alert.businessName}
                        </span>
                        <Badge variant="secondary">{alert.planName}</Badge>
                        <StatusBadge tone={alert.statusBadgeTone}>
                          {alert.statusBadgeLabel}
                        </StatusBadge>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        {!isPastDue && alert.formattedEndDate ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                            {t("dashboard.alerts.endsOn", {
                              date: alert.formattedEndDate,
                            })}
                          </span>
                        ) : null}

                        {!isPastDue && alert.daysRemainingLabel ? (
                          <span className="font-medium text-foreground">
                            {alert.daysRemainingLabel}
                          </span>
                        ) : null}

                        {isPastDue ? (
                          <span>{t("dashboard.alerts.pastDueHint")}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <span className="text-sm font-semibold text-foreground">
                        {alert.formattedRevenueAtRisk}
                      </span>
                      <AppLink
                        to={alert.profilePath}
                        variant={APP_LINK_VARIANT.TEXT}
                      >
                        <span className="inline-flex items-center gap-1">
                          {t("dashboard.alerts.openBusinessProfile")}
                          <ArrowRight
                            aria-hidden="true"
                            className="h-3.5 w-3.5"
                          />
                        </span>
                      </AppLink>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </CardContent>

        {viewModel.viewState === VIEW_STATE.READY &&
        (viewModel.showExpandAction || viewModel.isExpanded) ? (
          <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <span className="text-xs text-muted-foreground">
              {t("dashboard.alerts.showingSummary", {
                shown: viewModel.alerts.length,
                total: viewModel.totalCount,
              })}
            </span>

            {viewModel.showExpandAction ? (
              <Button
                onClick={viewModel.handleExpandAll}
                size={BUTTON_SIZE.SM}
                variant={BUTTON_VARIANT.OUTLINE}
              >
                {t("dashboard.alerts.viewAll", {
                  total: viewModel.totalCount,
                })}
              </Button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  disabled={!viewModel.hasPreviousPage}
                  onClick={viewModel.handlePreviousPage}
                  size={BUTTON_SIZE.SM}
                  variant={BUTTON_VARIANT.OUTLINE}
                >
                  {t("dashboard.alerts.previousPage")}
                </Button>
                <span className="text-xs font-medium text-muted-foreground">
                  {t("dashboard.alerts.pageIndicator", {
                    current: viewModel.currentPageNumber,
                    total: viewModel.totalPages,
                  })}
                </span>
                <Button
                  disabled={!viewModel.hasNextPage}
                  onClick={viewModel.handleNextPage}
                  size={BUTTON_SIZE.SM}
                  variant={BUTTON_VARIANT.OUTLINE}
                >
                  {t("dashboard.alerts.nextPage")}
                </Button>
                <Button
                  onClick={viewModel.handleCollapsePreview}
                  size={BUTTON_SIZE.SM}
                  variant={BUTTON_VARIANT.GHOST}
                >
                  {t("dashboard.alerts.collapsePreview")}
                </Button>
              </div>
            )}
          </CardFooter>
        ) : null}
      </Card>
    </section>
  );
};
