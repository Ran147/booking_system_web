import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

interface PublicServiceCardPageObject {
  readonly button: () => HTMLButtonElement;
  readonly click: () => Promise<void>;
  readonly enter: () => Promise<void>;
  readonly space: () => Promise<void>;
}

/** Operates the single service-card action through native button semantics. */
export const createPublicServiceCardPage = (
  name: string,
): PublicServiceCardPageObject => {
  const user = userEvent.setup();
  const button = (): HTMLButtonElement => screen.getByRole("button", { name });
  return {
    button,
    click: async (): Promise<void> => {
      await user.click(button());
    },
    enter: async (): Promise<void> => {
      button().focus();
      await user.keyboard("{Enter}");
    },
    space: async (): Promise<void> => {
      button().focus();
      await user.keyboard(" ");
    },
  };
};
