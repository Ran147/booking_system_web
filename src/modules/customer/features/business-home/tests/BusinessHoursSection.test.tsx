import { screen, within } from "@testing-library/react";
import {
  renderWithProviders,
  SIGNED_OUT_SESSION,
  testI18n,
} from "@/test-utils";
import { BusinessHoursSection } from "../components/BusinessHoursSection";

it("KAN-112: compact schedule retains split ranges, closed days and explicit business timezone", () => {
  renderWithProviders(
    <BusinessHoursSection
      openingHours={[
        {
          day: "monday",
          label: "Monday",
          ranges: ["09:00 – 12:00", "14:00 – 18:00"],
        },
        { day: "sunday", label: "Sunday", ranges: [] },
      ]}
      timeZone="America/Costa_Rica"
    />,
    { session: SIGNED_OUT_SESSION },
  );
  const hours = screen.getByRole("region", {
    name: testI18n.t("customer:businessHome.hours.title"),
  });
  expect(within(hours).getByText("09:00 – 12:00")).toBeInTheDocument();
  expect(within(hours).getByText("14:00 – 18:00")).toBeInTheDocument();
  expect(
    within(hours).getByText(testI18n.t("customer:businessHome.hours.closed")),
  ).toBeInTheDocument();
  expect(hours).toHaveTextContent("America/Costa_Rica");
});
it("KAN-112: unavailable schedule never invents hours or timezone", () => {
  renderWithProviders(
    <BusinessHoursSection openingHours={[]} timeZone={null} />,
    { session: SIGNED_OUT_SESSION },
  );
  expect(
    screen.getByText(testI18n.t("customer:businessHome.hours.unavailable")),
  ).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
  expect(screen.queryByText(/America\//)).not.toBeInTheDocument();
});
