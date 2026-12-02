import { screen } from "@testing-library/react";
import { BUSINESS_STATUS, type BusinessPublicProfile } from "@/domain";
import {
  renderWithProviders,
  SIGNED_OUT_SESSION,
  testI18n,
} from "@/test-utils";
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
it("KAN-107: identity is static only on the exact business home", () => {
  renderWithProviders(<CustomerNavbar business={business} />, {
    initialPath: "/negocio-real?view=catalog",
    session: SIGNED_OUT_SESSION,
  });
  expect(screen.getByText(business.name)).toBeInTheDocument();
  expect(
    screen.queryByRole("link", {
      name: testI18n.t("customer:layout.navbar.businessHomeLabel", {
        businessName: business.name,
      }),
    }),
  ).not.toBeInTheDocument();
});
it("KAN-107: child pages keep a real link back to the current business", () => {
  renderWithProviders(<CustomerNavbar business={business} />, {
    initialPath: "/negocio-real/book/service-a",
    session: SIGNED_OUT_SESSION,
  });
  expect(
    screen.getByRole("link", {
      name: testI18n.t("customer:layout.navbar.businessHomeLabel", {
        businessName: business.name,
      }),
    }),
  ).toHaveAttribute("href", "/negocio-real");
});
