import { screen, within, act } from "@testing-library/react";
import { AppLink } from "@/components/common";
import { renderRoutesWithProviders, SIGNED_OUT_SESSION } from "@/test-utils";
import { createCustomerNavigationMenuPage } from "./CustomerNavigationMenu.page";
import { CustomerNavigationMenu } from "../components/CustomerNavbar/CustomerNavigationMenu";
const renderMenu = (): ReturnType<typeof renderRoutesWithProviders> =>
  renderRoutesWithProviders(
    [
      {
        path: "/:businessSlug/*",
        element: (
          <CustomerNavigationMenu>
            {(closeMenu) => (
              <AppLink onClick={closeMenu} to="/negocio-real/my-bookings">
                Bookings
              </AppLink>
            )}
          </CustomerNavigationMenu>
        ),
      },
    ],
    { initialPath: "/negocio-real", session: SIGNED_OUT_SESSION },
  );
it("KAN-110: mobile action menu has focus containment, Escape and focus restoration", async () => {
  renderMenu();
  const page = createCustomerNavigationMenuPage();
  await page.open();
  expect(page.close()).toHaveFocus();
  await page.shiftTab();
  expect(within(page.menu()).getByRole("link")).toHaveFocus();
  await page.tab();
  expect(page.close()).toHaveFocus();
  await page.escape();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(page.trigger()).toHaveFocus();
});
it("KAN-110: route/query and tenant changes close mobile actions", async () => {
  const view = renderMenu();
  const page = createCustomerNavigationMenuPage();
  await page.open();
  await act(async () => {
    await view.router.navigate("/negocio-real?tab=history");
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await act(async () => {
    await view.router.navigate(-1);
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await page.open();
  await act(async () => {
    await view.router.navigate("/otro-negocio/my-bookings");
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("KAN-110: selecting a destination closes the action menu", async () => {
  const view = renderMenu();
  const page = createCustomerNavigationMenuPage();
  await page.open();
  await page.navigate();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(view.router.state.location.pathname).toBe("/negocio-real/my-bookings");
});
