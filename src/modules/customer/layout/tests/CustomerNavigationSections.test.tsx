import { screen, within } from "@testing-library/react";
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
  ["/negocio-real", "businessAction"],
  ["/negocio-real/book", "bookAction"],
  ["/negocio-real/book/service-a?date=2026-11-23", "bookAction"],
  ["/negocio-real/book/service-a/confirm?startsAt=test", "bookAction"],
  ["/negocio-real/book/done/booking-a", "bookAction"],
  ["/negocio-real/my-bookings?tab=history", "myBookingsAction"],
  ["/negocio-real/my-bookings/booking-a", "myBookingsAction"],
] as const)(
  "KAN-96: route %s has exactly one non-interactive current section",
  (initialPath, key) => {
    renderWithProviders(<CustomerNavbar business={business} />, {
      initialPath,
      session: CUSTOMER_SESSION,
    });
    const navigation = screen.getByRole("navigation", {
      name: testI18n.t("customer:layout.navbar.landmarkLabel"),
    });
    const current = navigation.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.tagName).toBe("SPAN");
    expect(current[0]).toHaveTextContent(
      testI18n.t(`customer:layout.navbar.${key}`),
    );
    expect(current[0]).not.toHaveAttribute("href");
    expect(
      within(navigation).queryByRole("link", {
        name: testI18n.t(`customer:layout.navbar.${key}`),
      }),
    ).not.toBeInTheDocument();
  },
);
