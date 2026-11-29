import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ErrorMessageKey } from "@/constants";
import type { BookingStatus, CustomerStatus } from "@/domain";
import { testI18n } from "@/test-utils/testI18n";

export type CustomerProfileMetric =
  "cancelled" | "lastVisit" | "noShow" | "total";

export interface CustomerProfileScreenPageObject {
  readonly clickNextPage: () => Promise<void>;
  readonly clickRetry: () => Promise<void>;
  readonly findAccountBadge: (hasAccount: boolean) => Promise<HTMLElement>;
  readonly findBookingStatus: (status: BookingStatus) => Promise<HTMLElement>;
  readonly findCustomerStatus: (status: CustomerStatus) => Promise<HTMLElement>;
  readonly findErrorMessage: (
    messageKey: ErrorMessageKey,
  ) => Promise<HTMLElement>;
  readonly findMetricCard: (
    metric: CustomerProfileMetric,
  ) => Promise<HTMLElement>;
  readonly findNoBookings: () => Promise<HTMLElement>;
  readonly findNoVisits: () => Promise<HTMLElement>;
  readonly findAllText: (text: string) => Promise<HTMLElement[]>;
  readonly findText: (text: string) => Promise<HTMLElement>;
}

export const createCustomerProfileScreen =
  (): CustomerProfileScreenPageObject => {
    const user = userEvent.setup();

    const clickButton = async (name: string): Promise<void> => {
      await user.click(await screen.findByRole("button", { name }));
    };

    return {
      clickNextPage: () =>
        clickButton(testI18n.t("common:pagination.nextAction")),
      clickRetry: () =>
        clickButton(testI18n.t("business:customers.list.retryAction")),
      findAccountBadge: (hasAccount: boolean) =>
        screen.findByText(
          hasAccount
            ? testI18n.t("business:customers.profile.hasAccount")
            : testI18n.t("business:customers.profile.noAccount"),
        ),
      findBookingStatus: (status: BookingStatus) =>
        screen.findByText(testI18n.t(`common:bookingStatus.${status}`)),
      findCustomerStatus: (status: CustomerStatus) =>
        screen.findByText(testI18n.t(`common:customerStatus.${status}`)),
      findErrorMessage: (messageKey: ErrorMessageKey) =>
        screen.findByText(testI18n.t(messageKey)),
      // The card that holds a metric's label and its value.
      findMetricCard: async (
        metric: CustomerProfileMetric,
      ): Promise<HTMLElement> => {
        const label = await screen.findByText(
          testI18n.t(`business:customers.profile.metrics.${metric}`),
        );
        if (!label.parentElement) {
          throw new Error(`No metric card for ${metric}`);
        }
        return label.parentElement;
      },
      findNoBookings: () =>
        screen.findByText(testI18n.t("business:customers.profile.noBookings")),
      findNoVisits: () =>
        screen.findByText(testI18n.t("business:customers.profile.noVisits")),
      findAllText: (text: string) => screen.findAllByText(text),
      findText: (text: string) => screen.findByText(text),
    };
  };
