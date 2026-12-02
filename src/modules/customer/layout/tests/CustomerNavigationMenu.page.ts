import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testI18n } from "@/test-utils";

export interface CustomerNavigationMenuPage {
  readonly trigger: () => HTMLElement;
  readonly menu: () => HTMLElement;
  readonly close: () => HTMLElement;
  readonly open: () => Promise<void>;
  readonly shiftTab: () => Promise<void>;
  readonly tab: () => Promise<void>;
  readonly escape: () => Promise<void>;
  readonly navigate: () => Promise<void>;
}
/** All menu interactions use translated accessible controls. */
export const createCustomerNavigationMenuPage =
  (): CustomerNavigationMenuPage => {
    const user = userEvent.setup();
    const trigger = (): HTMLElement =>
      screen.getByRole("button", {
        name: testI18n.t("customer:layout.navbar.mobileMenuAction"),
      });
    const menu = (): HTMLElement =>
      screen.getByRole("dialog", {
        name: testI18n.t("customer:layout.navbar.menuTitle"),
      });
    return {
      trigger,
      menu,
      close: (): HTMLElement =>
        within(menu()).getByRole("button", {
          name: testI18n.t("customer:layout.navbar.closeMenuAction"),
        }),
      open: async (): Promise<void> => {
        await user.click(trigger());
      },
      shiftTab: async (): Promise<void> => {
        await user.tab({ shift: true });
      },
      tab: async (): Promise<void> => {
        await user.tab();
      },
      escape: async (): Promise<void> => {
        await user.keyboard("{Escape}");
      },
      navigate: async (): Promise<void> => {
        await user.click(within(menu()).getByRole("link"));
      },
    };
  };
