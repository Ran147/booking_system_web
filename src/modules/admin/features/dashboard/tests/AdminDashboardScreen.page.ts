import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

export interface AdminDashboardScreenPage {
  readonly clickRefresh: () => Promise<void>;
  readonly clickResetFilters: () => Promise<void>;
  readonly clickRetry: () => Promise<void>;
  readonly findAlert: () => Promise<HTMLElement>;
  readonly findHeading: () => Promise<HTMLElement>;
  readonly findKpiValue: (tileId: string) => Promise<HTMLElement>;
  readonly findLoadingRegion: () => Promise<HTMLElement>;
  readonly findStorytellingHeading: () => Promise<HTMLElement>;
  readonly queryKpiValue: (tileId: string) => Nullable<HTMLElement>;
  readonly selectPlanFilter: (planId: string) => Promise<void>;
  readonly selectTimeframeFilter: (timeframe: string) => Promise<void>;
  readonly switchTrendMetricTab: (tabLabel: string) => Promise<void>;
}

export const createAdminDashboardScreenPage = (): AdminDashboardScreenPage => {
  const user = userEvent.setup();

  return {
    clickRefresh: async (): Promise<void> => {
      await user.click(
        screen.getByRole("button", {
          name: testI18n.t("admin:dashboard.filters.refresh"),
        }),
      );
    },
    clickResetFilters: async (): Promise<void> => {
      await user.click(
        screen.getByRole("button", {
          name: testI18n.t("admin:dashboard.filters.reset"),
        }),
      );
    },
    clickRetry: async (): Promise<void> => {
      await user.click(
        screen.getByRole("button", {
          name: testI18n.t("admin:dashboard.metrics.retry"),
        }),
      );
    },
    findAlert: (): Promise<HTMLElement> => screen.findByRole("alert"),
    findHeading: (): Promise<HTMLElement> =>
      screen.findByRole("heading", {
        level: 1,
        name: testI18n.t("admin:dashboard.title"),
      }),
    findKpiValue: (tileId: string): Promise<HTMLElement> =>
      screen.findByTestId(`kpi-value-${tileId}`),
    findLoadingRegion: (): Promise<HTMLElement> =>
      screen.findByRole("status", {
        name: testI18n.t("admin:dashboard.metrics.loadingLabel"),
      }),
    findStorytellingHeading: (): Promise<HTMLElement> =>
      screen.findByRole("region", {
        name: /.+/,
      }),
    queryKpiValue: (tileId: string): Nullable<HTMLElement> =>
      screen.queryByTestId(`kpi-value-${tileId}`),
    selectPlanFilter: async (planId: string): Promise<void> => {
      await user.selectOptions(
        screen.getByLabelText(testI18n.t("admin:dashboard.filters.planLabel")),
        planId,
      );
    },
    selectTimeframeFilter: async (timeframe: string): Promise<void> => {
      await user.selectOptions(
        screen.getByLabelText(
          testI18n.t("admin:dashboard.filters.timeframeLabel"),
        ),
        timeframe,
      );
    },
    switchTrendMetricTab: async (tabLabel: string): Promise<void> => {
      await user.click(screen.getByRole("tab", { name: tabLabel }));
    },
  };
};
