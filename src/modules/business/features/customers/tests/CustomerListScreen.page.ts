import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ErrorMessageKey } from "@/constants";
import type { CustomerStatus } from "@/domain";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

export interface CustomerListScreenPageObject {
  readonly clickClearFilters: () => Promise<void>;
  readonly clickNextPage: () => Promise<void>;
  readonly clickPreviousPage: () => Promise<void>;
  readonly clickRetry: () => Promise<void>;
  readonly findCreateButton: () => Promise<HTMLElement>;
  readonly findEmptyState: () => Promise<HTMLElement>;
  readonly findErrorMessage: (
    messageKey: ErrorMessageKey,
  ) => Promise<HTMLElement>;
  readonly findNoResultsState: () => Promise<HTMLElement>;
  readonly findProfileLink: (customerName: string) => Promise<HTMLElement>;
  readonly findPaginationSummary: (
    count: number,
    pageNumber: number,
  ) => Promise<HTMLElement>;
  readonly findReadOnlyNotice: () => Promise<HTMLElement>;
  readonly findStatusBadge: (status: CustomerStatus) => Promise<HTMLElement>;
  readonly findText: (text: string) => Promise<HTMLElement>;
  readonly queryReadOnlyNotice: () => Nullable<HTMLElement>;
  readonly queryTable: () => Nullable<HTMLElement>;
  readonly queryText: (text: string) => Nullable<HTMLElement>;
  readonly selectStatusFilter: (status: CustomerStatus | "") => Promise<void>;
  readonly typeSearch: (searchTerm: string) => Promise<void>;
}

export const createCustomerListScreen = (): CustomerListScreenPageObject => {
  const user = userEvent.setup();

  const clickButton = async (name: string): Promise<void> => {
    await user.click(await screen.findByRole("button", { name }));
  };

  return {
    clickClearFilters: () =>
      clickButton(testI18n.t("business:customers.list.clearFiltersAction")),
    clickNextPage: () =>
      clickButton(testI18n.t("common:pagination.nextAction")),
    clickPreviousPage: () =>
      clickButton(testI18n.t("common:pagination.previousAction")),
    clickRetry: () =>
      clickButton(testI18n.t("business:customers.list.retryAction")),
    findCreateButton: () =>
      screen.findByRole("button", {
        name: testI18n.t("business:customers.list.createAction"),
      }),
    findEmptyState: () =>
      screen.findByText(testI18n.t("business:customers.list.empty")),
    findErrorMessage: (messageKey: ErrorMessageKey) =>
      screen.findByText(testI18n.t(messageKey)),
    findNoResultsState: () =>
      screen.findByText(testI18n.t("business:customers.list.noResults")),
    findProfileLink: (customerName: string) =>
      screen.findByRole("link", { name: customerName }),
    findPaginationSummary: (count: number, pageNumber: number) =>
      screen.findByText(
        testI18n.t("common:pagination.summary", { count, pageNumber }),
      ),
    findReadOnlyNotice: () =>
      screen.findByText(testI18n.t("business:errors.readOnly")),
    findStatusBadge: (status: CustomerStatus) =>
      screen.findByText(testI18n.t(`common:customerStatus.${status}`), {
        selector: "span",
      }),
    findText: (text: string) => screen.findByText(text),
    queryReadOnlyNotice: () =>
      screen.queryByText(testI18n.t("business:errors.readOnly")),
    queryTable: () => screen.queryByRole("table"),
    queryText: (text: string) => screen.queryByText(text),
    selectStatusFilter: async (status: CustomerStatus | ""): Promise<void> => {
      await user.selectOptions(
        await screen.findByLabelText(
          testI18n.t("business:customers.list.statusFilterLabel"),
        ),
        status,
      );
    },
    typeSearch: async (searchTerm: string): Promise<void> => {
      const searchInput = await screen.findByLabelText(
        testI18n.t("business:customers.list.searchLabel"),
      );
      await user.clear(searchInput);
      await user.type(searchInput, searchTerm);
    },
  };
};
