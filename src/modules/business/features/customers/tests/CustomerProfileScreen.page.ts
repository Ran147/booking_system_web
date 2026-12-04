import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ARIA_ROLE, type ErrorMessageKey } from "@/constants";
import type { BookingStatus, CustomerStatus } from "@/domain";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

export type CustomerProfileMetric =
  "cancelled" | "lastVisit" | "noShow" | "total";

export interface CustomerProfileScreenPageObject {
  readonly cancelBlock: () => Promise<void>;
  readonly confirmUnblock: () => Promise<void>;
  readonly clickNextPage: () => Promise<void>;
  readonly clickRetry: () => Promise<void>;
  readonly confirmBlock: () => Promise<void>;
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
  readonly findBlockAction: () => Promise<HTMLElement>;
  readonly findStatusHistory: () => Promise<HTMLElement>;
  readonly findUnblockAction: () => Promise<HTMLElement>;
  readonly findText: (text: string) => Promise<HTMLElement>;
  readonly getBlockNote: () => HTMLElement;
  readonly openBlockDialog: () => Promise<void>;
  readonly openUnblockDialog: () => Promise<void>;
  readonly queryBlockAction: () => Nullable<HTMLElement>;
  readonly queryBlockDialog: () => Nullable<HTMLElement>;
  readonly queryUnblockDialog: () => Nullable<HTMLElement>;
  readonly typeBlockNote: (note: string) => Promise<void>;
  readonly typeUnblockNote: (note: string) => Promise<void>;
}

export const createCustomerProfileScreen =
  (): CustomerProfileScreenPageObject => {
    const user = userEvent.setup();

    const clickButton = async (name: string): Promise<void> => {
      await user.click(await screen.findByRole("button", { name }));
    };

    const blockActionName = (): string =>
      testI18n.t("business:customers.block.action");
    const blockNoteLabel = (): string =>
      testI18n.t("business:customers.block.noteLabel");
    const unblockActionName = (): string =>
      testI18n.t("business:customers.unblock.action");

    return {
      cancelBlock: () => clickButton(testI18n.t("common:actions.cancel")),
      clickNextPage: () =>
        clickButton(testI18n.t("common:pagination.nextAction")),
      clickRetry: () =>
        clickButton(testI18n.t("business:customers.list.retryAction")),
      confirmBlock: () =>
        clickButton(testI18n.t("business:customers.block.confirmAction")),
      confirmUnblock: () =>
        clickButton(testI18n.t("business:customers.unblock.confirmAction")),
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
      findBlockAction: () =>
        screen.findByRole(ARIA_ROLE.BUTTON, { name: blockActionName() }),
      // The "Status history" card of the profile (AC-KAN-94-05).
      findStatusHistory: () =>
        screen.findByRole(ARIA_ROLE.REGION, {
          name: testI18n.t("business:customers.statusHistory.title"),
        }),
      findText: (text: string) => screen.findByText(text),
      findUnblockAction: () =>
        screen.findByRole(ARIA_ROLE.BUTTON, { name: unblockActionName() }),
      getBlockNote: () =>
        screen.getByLabelText(blockNoteLabel(), { exact: false }),
      openBlockDialog: () => clickButton(blockActionName()),
      openUnblockDialog: () => clickButton(unblockActionName()),
      queryBlockAction: () =>
        screen.queryByRole(ARIA_ROLE.BUTTON, { name: blockActionName() }),
      queryBlockDialog: () =>
        screen.queryByRole(ARIA_ROLE.DIALOG, {
          name: testI18n.t("business:customers.block.title"),
        }),
      queryUnblockDialog: () =>
        screen.queryByRole(ARIA_ROLE.DIALOG, {
          name: testI18n.t("business:customers.unblock.title"),
        }),
      typeUnblockNote: async (note: string): Promise<void> => {
        await user.type(
          screen.getByLabelText(
            testI18n.t("business:customers.unblock.noteLabel"),
            { exact: false },
          ),
          note,
        );
      },
      typeBlockNote: async (note: string): Promise<void> => {
        await user.type(
          screen.getByLabelText(blockNoteLabel(), { exact: false }),
          note,
        );
      },
    };
  };
