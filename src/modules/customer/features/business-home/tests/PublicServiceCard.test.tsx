import { screen } from "@testing-library/react";
import { renderWithProviders, SIGNED_OUT_SESSION } from "@/test-utils";
import { createPublicServiceCardPage } from "./PublicServiceCard.page";
import { PublicServiceCard } from "../components/PublicServiceCard";

const service = {
  id: "service-one",
  name: "Public service",
  description: "Public description",
  durationMinutes: 45,
  priceInCents: 2500,
};

describe("KAN-113/KAN-114: full service-card action", () => {
  it.each(["click", "enter", "space"] as const)(
    "%s opens exactly one existing detail action",
    async (action) => {
      const onServiceClick = vi.fn();
      renderWithProviders(
        <PublicServiceCard
          currency="USD"
          onServiceClick={onServiceClick}
          service={service}
        />,
        { session: SIGNED_OUT_SESSION },
      );
      const page = createPublicServiceCardPage(service.name);
      expect(screen.getAllByRole("button")).toHaveLength(1);
      expect(page.button()).toHaveAttribute("aria-haspopup", "dialog");
      expect(page.button().querySelector("button, a, input")).toBeNull();
      await page[action]();
      expect(onServiceClick).toHaveBeenCalledExactlyOnceWith(service.id);
    },
  );
  it("retains its visible name, optional description, price and duration", () => {
    renderWithProviders(
      <PublicServiceCard
        currency="USD"
        onServiceClick={vi.fn()}
        service={service}
      />,
      { session: SIGNED_OUT_SESSION },
    );
    expect(
      screen.getByRole("heading", { name: service.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(service.description)).toBeInTheDocument();
    expect(
      createPublicServiceCardPage(service.name).button(),
    ).toHaveAccessibleDescription(/45/);
  });
});

it("KAN-113: no dead interactive control before a real detail owner is connected", () => {
  renderWithProviders(<PublicServiceCard currency="USD" service={service} />, {
    session: SIGNED_OUT_SESSION,
  });
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: service.name }),
  ).toBeInTheDocument();
});
