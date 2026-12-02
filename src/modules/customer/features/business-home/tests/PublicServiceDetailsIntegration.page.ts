import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testI18n } from "@/test-utils";

export interface PublicServiceDetailsIntegrationPage {
  readonly clickClose: () => Promise<void>;
  readonly clickRetry: () => Promise<void>;
  readonly clickService: (name: string) => Promise<void>;
  readonly closeButton: () => HTMLElement;
  readonly dialog: () => HTMLElement;
  readonly findDialog: () => Promise<HTMLElement>;
  readonly keyboard: (keys: string) => Promise<void>;
  readonly serviceButton: (name: string) => HTMLElement;
}

export const createPublicServiceDetailsIntegrationPage =
  (): PublicServiceDetailsIntegrationPage => {
    const user = userEvent.setup();
    const serviceButton = (name: string): HTMLElement =>
      screen.getByRole("button", { name });
    const dialog = (): HTMLElement => screen.getByRole("dialog");
    const closeButton = (): HTMLElement =>
      within(dialog()).getByRole("button", {
        name: testI18n.t("customer:businessHome.details.closeAction"),
      });
    return {
      clickClose: async (): Promise<void> => {
        await user.click(closeButton());
      },
      clickRetry: async (): Promise<void> => {
        await user.click(
          within(dialog()).getByRole("button", {
            name: testI18n.t("customer:businessHome.details.retryAction"),
          }),
        );
      },
      clickService: async (name: string): Promise<void> => {
        await user.click(serviceButton(name));
      },
      closeButton,
      dialog,
      findDialog: (): Promise<HTMLElement> => screen.findByRole("dialog"),
      keyboard: async (keys: string): Promise<void> => {
        await user.keyboard(keys);
      },
      serviceButton,
    };
  };
