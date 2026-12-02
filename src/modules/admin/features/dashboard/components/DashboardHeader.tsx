import { RefreshCw, RotateCcw } from "lucide-react";
import type { ChangeEvent, ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  BUTTON_SIZE,
  BUTTON_VARIANT,
  SelectField,
  type SelectFieldOption,
} from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import type { Nullable } from "@/types";
import type { DashboardTimeframe } from "../constants/AdminDashboard.constants";

/**
 * Propiedades de la cabecera y barra de filtros del Dashboard Global.
 */
export interface DashboardHeaderProps {
  readonly computedAtLabel: Nullable<string>;
  readonly hasActiveFilters: boolean;
  readonly isFetching: boolean;
  readonly onPlanFilterChange: (planId: string) => void;
  readonly onRefresh: () => void;
  readonly onResetFilters: () => void;
  readonly onTimeframeChange: (timeframe: string) => void;
  readonly planOptions: readonly SelectFieldOption[];
  readonly selectedPlanId: string;
  readonly selectedTimeframe: DashboardTimeframe;
  readonly timeframeOptions: readonly SelectFieldOption[];
}

export const DashboardHeader = ({
  computedAtLabel,
  hasActiveFilters,
  isFetching,
  onPlanFilterChange,
  onRefresh,
  onResetFilters,
  onTimeframeChange,
  planOptions,
  selectedPlanId,
  selectedTimeframe,
  timeframeOptions,
}: DashboardHeaderProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.ADMIN);

  const handleTimeframeSelect = (event: ChangeEvent<HTMLSelectElement>): void =>
    onTimeframeChange(event.target.value);

  const handlePlanSelect = (event: ChangeEvent<HTMLSelectElement>): void =>
    onPlanFilterChange(event.target.value);

  return (
    <header className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t("dashboard.title")}
          </h1>
          {computedAtLabel ? (
            <Badge variant="outline">{computedAtLabel}</Badge>
          ) : null}
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {t("dashboard.subtitle")}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-44">
          <SelectField
            id="dashboard-timeframe-filter"
            label={t("dashboard.filters.timeframeLabel")}
            name="dashboardTimeframe"
            onChange={handleTimeframeSelect}
            options={timeframeOptions}
            value={selectedTimeframe}
          />
        </div>

        <div className="min-w-44">
          <SelectField
            id="dashboard-plan-filter"
            label={t("dashboard.filters.planLabel")}
            name="dashboardPlan"
            onChange={handlePlanSelect}
            options={planOptions}
            value={selectedPlanId}
          />
        </div>

        {hasActiveFilters ? (
          <Button
            onClick={onResetFilters}
            size={BUTTON_SIZE.MD}
            variant={BUTTON_VARIANT.GHOST}
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            {t("dashboard.filters.reset")}
          </Button>
        ) : null}

        <Button
          disabled={isFetching}
          onClick={onRefresh}
          size={BUTTON_SIZE.MD}
          variant={BUTTON_VARIANT.OUTLINE}
        >
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
          {isFetching
            ? t("dashboard.filters.refreshing")
            : t("dashboard.filters.refresh")}
        </Button>
      </div>
    </header>
  );
};
