import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AppLink, Image } from "@/components";
import { I18N_NAMESPACE } from "@/constants";
import { useCustomerNavbarViewModel } from "@/modules/customer/layout/hooks/useCustomerNavbarViewModel";
import type { CustomerNavbarProps } from "@/modules/customer/layout/models";
import { CustomerNavbarActions } from "./CustomerNavbarActions";
import { CustomerNavigationMenu } from "./CustomerNavigationMenu";

export const CustomerNavbar = ({
  business = null,
}: CustomerNavbarProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const {
    businessHomePath,
    businessName,
    handleLogoError,
    isBusinessHome,
    logoUrl,
    bookPath,
    isBookingCurrent,
    myBookingsPath,
    isMyBookingsCurrent,
    handleSignOut,
    isSessionLoading,
    isSignedIn,
    isSigningOut,
    signInPath,
  } = useCustomerNavbarViewModel(business);

  const actions = {
    businessHomePath,
    isBusinessHome,
    bookPath,
    isBookingCurrent,
    myBookingsPath,
    isMyBookingsCurrent,
    isSessionLoading,
    isSignedIn,
    isSigningOut,
    onSignOut: handleSignOut,
    signInPath,
  };
  const identity = businessName ? (
    <>
      {logoUrl ? (
        <Image
          alt={businessName}
          className="size-10 shrink-0 rounded-full border border-border bg-card object-cover"
          onError={handleLogoError}
          src={logoUrl}
        />
      ) : null}
      <span className="truncate text-base font-semibold sm:text-lg">
        {businessName}
      </span>
    </>
  ) : null;
  return (
    <header className="border-b border-border bg-background">
      <nav
        aria-label={t("layout.navbar.landmarkLabel")}
        className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
      >
        {businessHomePath && businessName ? (
          isBusinessHome ? (
            <span className="flex min-w-0 max-w-full items-center gap-3 text-foreground">
              {identity}
            </span>
          ) : (
            <AppLink
              aria-label={t("layout.navbar.businessHomeLabel", {
                businessName,
              })}
              className="flex min-w-0 max-w-full items-center gap-3 text-foreground no-underline hover:no-underline"
              to={businessHomePath}
            >
              {identity}
            </AppLink>
          )
        ) : (
          <p className="text-base font-semibold sm:text-lg">
            {t("layout.title")}
          </p>
        )}
        <div className="hidden md:block">
          <CustomerNavbarActions {...actions} />
        </div>
        <CustomerNavigationMenu>
          {(closeMenu) => (
            <CustomerNavbarActions
              {...actions}
              onNavigate={closeMenu}
              onSignOut={async (): Promise<void> => {
                closeMenu();
                await handleSignOut();
              }}
            />
          )}
        </CustomerNavigationMenu>
      </nav>
    </header>
  );
};
