import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pencil } from "lucide-react";
import { describe, expect, it } from "vitest";
import { Button, BUTTON_SIZE } from "@/components/common";
import { Tooltip } from "../Tooltip";

const EDIT_LABEL = "Editar";

const renderIconButton = (): void => {
  render(
    <Tooltip content={EDIT_LABEL}>
      <Button ariaLabel={EDIT_LABEL} size={BUTTON_SIZE.ICON}>
        <Pencil aria-hidden="true" />
      </Button>
    </Tooltip>,
  );
};

describe("Tooltip", () => {
  it("is hidden until the pointer reaches the trigger", () => {
    renderIconButton();

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows its text when the pointer is over the trigger", async () => {
    renderIconButton();

    await userEvent
      .setup()
      .hover(screen.getByRole("button", { name: EDIT_LABEL }));

    expect(await screen.findByRole("tooltip")).toHaveTextContent(EDIT_LABEL);
  });

  it("shows its text when the trigger gets keyboard focus", async () => {
    renderIconButton();

    await userEvent.setup().tab();

    expect(screen.getByRole("button", { name: EDIT_LABEL })).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent(EDIT_LABEL);
  });
});
