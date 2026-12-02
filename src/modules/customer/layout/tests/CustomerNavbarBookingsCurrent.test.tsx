import { screen } from "@testing-library/react";
import { BUSINESS_STATUS, type BusinessPublicProfile } from "@/domain";
import { renderWithProviders, CUSTOMER_SESSION, testI18n } from "@/test-utils";
import { CustomerNavbar } from "../components";
const business = {
  id: "business-a",
  slug: "negocio-real",
  name: "Negocio real",
  status: BUSINESS_STATUS.ACTIVE,
  logoUrl: null,
  description: null,
  contactEmail: null,
  contactPhone: null,
  socialLinks: [],
} satisfies BusinessPublicProfile;
it.each([
  "/negocio-real/my-bookings",
  "/negocio-real/my-bookings?tab=history&status=cancelled",
  "/negocio-real/my-bookings/booking-a",
])(
  "KAN-108: current bookings destination is not clickable on %s",
  (initialPath) => {
    renderWithProviders(<CustomerNavbar business={business} />, {
      initialPath,
      session: CUSTOMER_SESSION,
    });
    expect(
      screen.getByText(testI18n.t("customer:layout.navbar.myBookingsAction")),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.queryByRole("link", {
        name: testI18n.t("customer:layout.navbar.myBookingsAction"),
      }),
    ).not.toBeInTheDocument();
  },
);
it("KAN-108: a different business path is not marked current", () => {
  renderWithProviders(<CustomerNavbar business={business} />, {
    initialPath: "/otro-negocio/my-bookings",
    session: CUSTOMER_SESSION,
  });
  expect(
    screen.getByRole("link", {
      name: testI18n.t("customer:layout.navbar.myBookingsAction"),
    }),
  ).toHaveAttribute("href", "/negocio-real/my-bookings");
});
