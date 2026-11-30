import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ARIA_ROLE, type ErrorMessageKey } from "@/constants";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

export interface CustomerNotesScreenPageObject {
  readonly clickRetryNotes: () => Promise<void>;
  readonly clickSaveNote: () => Promise<void>;
  readonly findErrorMessage: (
    messageKey: ErrorMessageKey,
  ) => Promise<HTMLElement>;
  readonly findNoteItems: () => Promise<HTMLElement[]>;
  readonly findNotesEmpty: () => Promise<HTMLElement>;
  readonly findNotesSection: () => Promise<HTMLElement>;
  readonly findText: (text: string) => Promise<HTMLElement>;
  readonly findTextInNotes: (text: string) => Promise<HTMLElement>;
  readonly getNoteField: () => HTMLElement;
  readonly getSaveButton: () => HTMLElement;
  readonly queryText: (text: string) => Nullable<HTMLElement>;
  readonly typeNote: (text: string) => Promise<void>;
}

const notesTitle = (): string => testI18n.t("business:customers.notes.title");

export const createCustomerNotesScreen = (): CustomerNotesScreenPageObject => {
  const user = userEvent.setup();

  const findNotesSection = (): Promise<HTMLElement> =>
    screen.findByRole(ARIA_ROLE.REGION, { name: notesTitle() });

  const getNoteField = (): HTMLElement =>
    within(
      screen.getByRole(ARIA_ROLE.REGION, { name: notesTitle() }),
    ).getByRole(ARIA_ROLE.TEXTBOX);

  return {
    clickRetryNotes: async (): Promise<void> => {
      const section = await findNotesSection();
      await user.click(
        within(section).getByRole(ARIA_ROLE.BUTTON, {
          name: testI18n.t("business:customers.list.retryAction"),
        }),
      );
    },
    clickSaveNote: async (): Promise<void> => {
      await user.click(
        await screen.findByRole(ARIA_ROLE.BUTTON, {
          name: testI18n.t("business:customers.notes.saveAction"),
        }),
      );
    },
    findErrorMessage: (messageKey: ErrorMessageKey) =>
      screen.findByText(testI18n.t(messageKey)),
    findNoteItems: async (): Promise<HTMLElement[]> =>
      within(await findNotesSection()).findAllByRole(ARIA_ROLE.LIST_ITEM),
    findNotesEmpty: () =>
      screen.findByText(testI18n.t("business:customers.notes.empty")),
    findNotesSection,
    findText: (text: string) => screen.findByText(text),
    // Inside the notes section: other profile sections (KAN-97) may show the
    // same read-only notice.
    findTextInNotes: async (text: string): Promise<HTMLElement> =>
      within(await findNotesSection()).findByText(text),
    getNoteField,
    getSaveButton: () =>
      screen.getByRole(ARIA_ROLE.BUTTON, {
        name: testI18n.t("business:customers.notes.saveAction"),
      }),
    queryText: (text: string) => screen.queryByText(text),
    typeNote: async (text: string): Promise<void> => {
      const section = await findNotesSection();
      await user.type(within(section).getByRole(ARIA_ROLE.TEXTBOX), text);
    },
  };
};
