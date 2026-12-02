import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testI18n } from "@/test-utils";
import type { Nullable } from "@/types";
import type { BusinessHomePageObject } from "./BusinessHomePageObject.interface";

export const createBusinessHomePage = (): BusinessHomePageObject => ({
  clickRetry: async (): Promise<void> => {
    await userEvent.click(
      screen.getByRole("button", {
        name: testI18n.t("customer:layout.retryAction"),
      }),
    );
  },
  getHoursSection: (): HTMLElement =>
    screen.getByRole("region", {
      name: testI18n.t("customer:businessHome.hours.title"),
    }),
  getDayHours: (dayName: string): HTMLElement =>
    within(
      screen.getByRole("region", {
        name: testI18n.t("customer:businessHome.hours.title"),
      }),
    ).getByText(dayName).nextElementSibling as HTMLElement,
  getInformationHeading: (): HTMLElement =>
    screen.getByRole("heading", {
      level: 1,
      name: testI18n.t("customer:businessHome.business.informationTitle"),
    }),
  getBusinessLogo: (accessibleName: string): HTMLElement =>
    within(
      screen.getByRole("navigation", {
        name: testI18n.t("customer:layout.navbar.landmarkLabel"),
      }),
    ).getByRole("img", { name: accessibleName }),
  getUnavailableStatus: (): HTMLElement => screen.getByRole("status"),
  queryBusinessLogo: (): Nullable<HTMLElement> => screen.queryByRole("img"),
});
