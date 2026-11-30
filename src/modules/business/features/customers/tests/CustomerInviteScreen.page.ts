import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ARIA_ROLE } from "@/constants";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

export interface CustomerInviteScreenPageObject {
  readonly cancelInvite: () => Promise<void>;
  readonly confirmInvite: () => Promise<void>;
  readonly findAlert: () => Promise<HTMLElement>;
  readonly findInviteAction: () => Promise<HTMLElement>;
  readonly findText: (text: RegExp | string) => Promise<HTMLElement>;
  readonly openInvite: () => Promise<void>;
  readonly queryDialog: () => Nullable<HTMLElement>;
  readonly queryInviteAction: () => Nullable<HTMLElement>;
}

export const createCustomerInviteScreen =
  (): CustomerInviteScreenPageObject => {
    const user = userEvent.setup();
    const inviteActionName = testI18n.t("business:customers.invite.action");

    const findInviteAction = (): Promise<HTMLElement> =>
      screen.findByRole(ARIA_ROLE.BUTTON, { name: inviteActionName });

    const clickInDialog = async (name: string): Promise<void> => {
      const dialog = await screen.findByRole(ARIA_ROLE.DIALOG);
      await user.click(within(dialog).getByRole(ARIA_ROLE.BUTTON, { name }));
    };

    return {
      cancelInvite: () => clickInDialog(testI18n.t("common:actions.cancel")),
      confirmInvite: () =>
        clickInDialog(testI18n.t("business:customers.invite.confirmAction")),
      findAlert: () => screen.findByRole(ARIA_ROLE.ALERT),
      findInviteAction,
      findText: (text: RegExp | string) => screen.findByText(text),
      openInvite: async (): Promise<void> => {
        await user.click(await findInviteAction());
      },
      queryDialog: () => screen.queryByRole(ARIA_ROLE.DIALOG),
      queryInviteAction: () =>
        screen.queryByRole(ARIA_ROLE.BUTTON, { name: inviteActionName }),
    };
  };
