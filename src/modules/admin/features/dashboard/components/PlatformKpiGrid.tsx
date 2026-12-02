import {
  Building2,
  CalendarCheck2,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardHeader,
  ErrorState,
  Spinner,
} from "@/components/common";
import {
  I18N_NAMESPACE,
  VIEW_STATE,
  type ErrorMessageKey,
  type ViewState,
} from "@/constants";
import { DASHBOARD_LIMIT } from "../constants/AdminDashboard.constants";
import type { FormattedKpiTile } from "../models";

/**
 * Propiedades del grid de mosaicos KPI globales del SaaS (KAN-187).
 */
export interface PlatformKpiGridProps {
  readonly errorMessageKey: ErrorMessageKey;
  readonly kpiTiles: readonly FormattedKpiTile[];
  readonly onRetry: () => void;
  readonly viewState: ViewState;
}

const renderKpiIcon = (tileId: string): ReactElement => {
  switch (tileId) {
    case "active-businesses":
      return <Building2 aria-hidden="true" className="h-5 w-5 text-primary" />;
    case "total-revenue":
      return <DollarSign aria-hidden="true" className="h-5 w-5 text-success" />;
    case "total-bookings":
      return (
        <CalendarCheck2 aria-hidden="true" className="h-5 w-5 text-tertiary" />
      );
    default:
      return (
        <TrendingUp
          aria-hidden="true"
          className="h-5 w-5 text-muted-foreground"
        />
      );
  }
};

const SKELETON_INDICES = Array.from(
  { length: DASHBOARD_LIMIT.SKELETON_TILE_COUNT },
  (_unused, index) => index,
);

export const PlatformKpiGrid = ({
  errorMessageKey,
  kpiTiles,
  onRetry,
  viewState,
}: PlatformKpiGridProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.ADMIN);

  if (viewState === VIEW_STATE.ERROR) {
    return (
      <section aria-label={t("dashboard.metrics.sectionAriaLabel")}>
        <ErrorState
          messageKey={errorMessageKey}
          onRetry={onRetry}
          retryLabel={t("dashboard.metrics.retry")}
        />
      </section>
    );
  }

  if (viewState === VIEW_STATE.LOADING) {
    return (
      <section
        aria-busy="true"
        aria-label={t("dashboard.metrics.loadingLabel")}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        role="status"
      >
        {SKELETON_INDICES.map((skeletonIndex) => (
          <Card key={skeletonIndex}>
            <CardContent className="flex min-h-32 flex-col justify-between gap-3 py-6">
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              <div className="flex items-center gap-3">
                <Spinner />
                <div className="h-8 w-1/2 animate-pulse rounded bg-muted" />
              </div>
              <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </section>
    );
  }

  return (
    <section
      aria-label={t("dashboard.metrics.sectionAriaLabel")}
      className="admin-dashboard-section grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {kpiTiles.map((tile) => (
        <Card key={tile.id}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              {tile.label}
            </h2>
            <span className="rounded-lg bg-muted p-2">
              {renderKpiIcon(tile.id)}
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <p
              className="text-3xl font-bold tracking-tight text-foreground"
              data-testid={`kpi-value-${tile.id}`}
            >
              {tile.formattedValue}
            </p>
            <p className="text-xs text-muted-foreground">{tile.helperText}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
};
