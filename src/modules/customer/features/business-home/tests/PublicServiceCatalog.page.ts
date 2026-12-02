import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testI18n } from "@/test-utils";

export interface PublicServiceCatalogPageObject {
  readonly clickNext: () => Promise<void>;
  readonly clickPrevious: () => Promise<void>;
  readonly clickRetry: () => Promise<void>;
  readonly findCatalog: () => Promise<HTMLElement>;
}

export const createPublicServiceCatalogPage =
  (): PublicServiceCatalogPageObject => {
    const user = userEvent.setup();

    return {
      clickNext: async (): Promise<void> => {
        await user.click(
          screen.getByRole("button", {
            name: testI18n.t("common:pagination.nextAction"),
          }),
        );
      },
      clickPrevious: async (): Promise<void> => {
        await user.click(
          screen.getByRole("button", {
            name: testI18n.t("common:pagination.previousAction"),
          }),
        );
      },
      clickRetry: async (): Promise<void> => {
        await user.click(
          screen.getByRole("button", {
            name: testI18n.t("customer:businessHome.catalog.retryAction"),
          }),
        );
      },
      findCatalog: () =>
        screen.findByRole("list", {
          name: testI18n.t("customer:businessHome.catalog.label"),
        }),
    };
  };
